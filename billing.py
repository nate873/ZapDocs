"""Authenticated Stripe billing for ZapDocs. Stripe is the billing source of truth."""
import os
import time
from urllib.parse import urlsplit
from flask import jsonify, request, g
import stripe

PLANS = {'professional': ('Professional', 'STRIPE_PRICE_PROFESSIONAL'), 'business': ('Business', 'STRIPE_PRICE_BUSINESS')}
TERMINAL = {'canceled', 'incomplete_expired'}


def register_billing(app, db, require_auth):
    def mode():
        value = os.getenv('ZAPDOCS_BILLING_MODE', 'beta').lower().strip()
        if value not in ('beta', 'test', 'live'):
            raise ValueError('Invalid billing mode.')
        return value

    def setup():
        m = mode()
        key = os.getenv('STRIPE_SECRET_KEY', '').strip()
        if m == 'beta':
            raise ValueError('Billing is disabled during beta.')
        if not key.startswith('sk_' + m + '_'):
            raise ValueError('Stripe key does not match the billing mode.')
        if m == 'live' and os.getenv('ZAPDOCS_ENABLE_LIVE_CHARGES') != 'true':
            raise ValueError('Live charges have not been enabled.')
        stripe.api_key = key
        base = os.getenv('ZAPDOCS_APP_URL', 'https://zapdocs.app').rstrip('/')
        parsed = urlsplit(base)
        if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
            raise ValueError('Invalid application URL.')
        return m, base + '/app?settings=billing'

    def account(m, create=False):
        uid = str(g.user_id)
        rows = db.table('billing_customers').select('stripe_customer_id').eq('user_id', uid).eq('mode', m).limit(1).execute().data or []
        if rows:
            return rows[0]['stripe_customer_id']
        if not create:
            return None
        # Stable key makes concurrent creation retry-safe within Stripe's idempotency window.
        c = stripe.Customer.create(metadata={'zapdocs_user_id': uid}, idempotency_key=f'zapdocs-customer-{m}-{uid}')
        db.table('billing_customers').upsert({'user_id': uid, 'mode': m, 'stripe_customer_id': c.id}, on_conflict='user_id,mode').execute()
        return c.id

    def subscriptions(cid):
        if not cid:
            return []
        return [s for s in stripe.Subscription.list(customer=cid, status='all', limit=100).auto_paging_iter() if s.status not in TERMINAL]

    def price_info():
        out = []
        for code, (label, env) in PLANS.items():
            pid = os.getenv(env, '').strip()
            if not pid:
                continue
            p = stripe.Price.retrieve(pid)
            if not p.active or p.type != 'recurring' or p.currency != 'usd' or p.recurring.interval != 'month' or p.recurring.interval_count != 1 or p.unit_amount is None or p.billing_scheme != 'per_unit' or p.recurring.usage_type != 'licensed':
                raise ValueError('Configure active, fixed USD monthly Stripe prices.')
            out.append({'id': code, 'label': label, 'amount': p.unit_amount, 'price_id': pid})
        return out

    def failure(exc):
        app.logger.warning('Billing operation failed: %s', type(exc).__name__)
        return jsonify(error='Billing is unavailable or not configured correctly. Please contact ZapDocs support.'), 503

    @app.get('/api/billing/status')
    @require_auth
    def billing_status():
        try:
            m = mode()
            if m == 'beta':
                return jsonify(mode=m, plans=[], subscriptions=[], invoices=[], has_customer=False)
            m, _ = setup()
            plans = price_info()
            cid = account(m)
            subs = []
            for s in subscriptions(cid):
                ids = [i.price.id for i in s['items'].data]
                names = [p['label'] for p in plans if p['price_id'] in ids]
                subs.append({'status': s.status, 'plan': ', '.join(names) or 'Stripe subscription', 'cancel_at_period_end': bool(s.cancel_at_period_end)})
            invoices = []
            if cid:
                for i in stripe.Invoice.list(customer=cid, limit=12).data:
                    invoices.append({'id': i.id, 'number': i.number, 'status': i.status, 'total': i.total, 'currency': i.currency, 'created': i.created, 'url': i.hosted_invoice_url})
            return jsonify(mode=m, plans=[{k:v for k,v in p.items() if k != 'price_id'} for p in plans], subscriptions=subs, invoices=invoices, has_customer=bool(cid))
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/checkout')
    @require_auth
    def billing_checkout():
        try:
            if mode() == 'beta':
                return jsonify(error='Billing is disabled during beta.'), 403
            m, return_url = setup()
            data = request.get_json(silent=True) or {}
            if not isinstance(data, dict):
                return jsonify(error='Invalid request.'), 400
            plan = next((p for p in price_info() if p['id'] == data.get('plan')), None)
            if not plan:
                return jsonify(error='Select an available subscription.'), 400
            cid = account(m, create=True)
            if subscriptions(cid):
                return jsonify(error='An existing subscription must be managed in the billing portal.'), 409
            # Reuse any pending session. Do not start a second subscription checkout.
            for session in stripe.checkout.Session.list(customer=cid, status='open', limit=100).auto_paging_iter():
                if session.mode == 'subscription' and session.url:
                    if session.metadata.get('plan') == plan['id']:
                        return jsonify(url=session.url)
                    return jsonify(error='A different checkout is already open. Complete it or wait for it to expire.'), 409
            s = stripe.checkout.Session.create(customer=cid, mode='subscription', line_items=[{'price':plan['price_id'],'quantity':1}], success_url=return_url+'&checkout=success', cancel_url=return_url+'&checkout=cancelled', client_reference_id=str(g.user_id), metadata={'plan':plan['id']}, subscription_data={'metadata':{'zapdocs_user_id':str(g.user_id),'plan':plan['id']}}, idempotency_key=f'zapdocs-checkout-{m}-{cid}-{int(time.time()//1800)}')
            return jsonify(url=s.url)
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/portal')
    @require_auth
    def billing_portal():
        try:
            if mode() == 'beta':
                return jsonify(error='Billing is disabled during beta.'), 403
            m, return_url = setup()
            cid = account(m)
            if not cid:
                return jsonify(error='No billing account yet. Start a subscription first.'), 404
            s = stripe.billing_portal.Session.create(customer=cid, return_url=return_url)
            return jsonify(url=s.url)
        except Exception as exc:
            return failure(exc)

    # Webhook intake is independent of checkout mode. This lets us verify
    # delivery during free beta without enabling paid checkout.
    @app.post('/api/billing/webhook')
    def billing_webhook():
        secret = os.getenv('STRIPE_WEBHOOK_SECRET', '').strip()
        webhook_mode = os.getenv('STRIPE_WEBHOOK_MODE', '').strip().lower()
        if not secret.startswith('whsec_') or webhook_mode not in ('test', 'live'):
            return jsonify(error='Webhook not configured.'), 503

        payload = request.get_data(cache=True)
        signature = request.headers.get('Stripe-Signature', '')
        if not signature:
            return jsonify(error='Missing Stripe signature.'), 400
        try:
            event = stripe.Webhook.construct_event(payload, signature, secret)
        except (ValueError, stripe.SignatureVerificationError):
            return jsonify(error='Invalid webhook payload or signature.'), 400

        if event.get('livemode') is not (webhook_mode == 'live'):
            return jsonify(error='Webhook environment mismatch.'), 400

        supported = {
            'checkout.session.completed',
            'checkout.session.async_payment_succeeded',
            'checkout.session.async_payment_failed',
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted',
            'invoice.paid',
            'invoice.payment_failed',
            'charge.refunded',
            'charge.dispute.created',
            'charge.dispute.closed',
        }
        event_type = event.get('type')
        if event_type not in supported:
            return jsonify(received=True, ignored=True), 200

        try:
            obj = event['data']['object']
            customer = obj.get('customer')
            if not isinstance(customer, str):
                customer = None
            # Store a minimal receipt, not card details or the entire payload.
            # This is an audit/intake step; no entitlement is granted here.
            db.table('billing_webhook_events').upsert({
                'mode': webhook_mode,
                'stripe_event_id': event['id'],
                'event_type': event_type,
                'stripe_object_id': obj.get('id'),
                'stripe_customer_id': customer,
                'stripe_created': event['created'],
            }, on_conflict='mode,stripe_event_id', ignore_duplicates=True).execute()
        except Exception as exc:
            # Non-2xx makes Stripe retry when storage is unavailable.
            return failure(exc)
        return jsonify(received=True), 200

