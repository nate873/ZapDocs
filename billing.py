"""ZapDocs subscriptions and account-level beta access.

Stripe is the source of truth for paid access. Beta grants are controlled only by
the service role/admin in Supabase, and never by user-editable metadata.
"""
import os
import threading
import time
import uuid
from collections import OrderedDict
from datetime import datetime, timezone
from urllib.parse import urlsplit

from flask import jsonify, request, g
try:
    import stripe
except ModuleNotFoundError as exc:
    if exc.name != 'stripe':
        raise
    stripe = None

PLANS = {
    'professional': ('Professional', 'STRIPE_PRICE_PROFESSIONAL'),
    'business': ('Business', 'STRIPE_PRICE_BUSINESS'),
}
# Beta is a real ZapDocs plan, managed by approved grants rather than Stripe.
# It must never be passed to the paid Checkout endpoint.
BETA_PLAN = {'id': 'beta', 'label': 'Beta', 'amount': 0, 'invite_only': True}
PACKAGE_PLAN = 'pay_as_you_go'
PACKAGE_LABEL = 'Pay As You Go'
PACKAGE_AMOUNT = 9900
PACKAGE_PRICE_ENV = 'STRIPE_PRICE_PAY_AS_YOU_GO'
MONTHLY_LIMITS = {'professional':10, 'business':25}
TERMINAL = {'canceled', 'incomplete_expired'}
ACCESS_CACHE_SECONDS = 15
CACHE_MAX = 1000


def billing_mode():
    value = os.getenv('ZAPDOCS_BILLING_MODE', 'beta').strip().lower()
    if value not in {'beta', 'test', 'live'}:
        raise ValueError('Invalid billing mode.')
    return value


def configured_prices():
    prices = {}
    for code, (label, env) in PLANS.items():
        value = os.getenv(env, '').strip()
        if value:
            if not value.startswith('price_'):
                raise ValueError('Stripe Price ID is invalid.')
            if value in prices:
                raise ValueError('Plan Price IDs must be distinct.')
            prices[value] = (code, label)
    return prices


def package_price_id():
    pid = os.getenv(PACKAGE_PRICE_ENV, '').strip()
    if pid and (not pid.startswith('price_') or pid in configured_prices()):
        raise ValueError('Configure a separate one-time Stripe Price ID.')
    return pid


def stripe_data(value):
    """Normalize Stripe SDK v15+ resources for dictionary-style validation.

    Earlier SDK StripeObjects inherit from dict. Newer SDK resources expose
    to_dict(), which recursively normalizes nested Stripe objects. Unexpected
    objects are treated as empty; the explicit eligibility checks fail closed.
    """
    if isinstance(value, dict):
        return value
    convert = getattr(value, 'to_dict', None)
    if callable(convert):
        mapped = convert()
        if isinstance(mapped, dict):
            return mapped
    return {}


def object_id(value):
    if isinstance(value, str):
        return value
    return stripe_data(value).get('id')


def valid_package_payment(session, payment, mode, expected_price, uid, customer_id):
    """Verify current Stripe objects, not client-provided prices or a redirect."""
    session = stripe_data(session)
    payment = stripe_data(payment)
    if (not expected_price or session.get('livemode') is not (mode == 'live')
        or session.get('mode') != 'payment' or session.get('status') != 'complete'
        or session.get('payment_status') != 'paid' or session.get('currency') != 'usd'
        or session.get('amount_total') != PACKAGE_AMOUNT
        or session.get('client_reference_id') != uid
        or object_id(session.get('customer')) != customer_id
        or (session.get('metadata') or {}).get('plan') != PACKAGE_PLAN
        or not payment or payment.get('livemode') is not (mode == 'live')
        or payment.get('id') != object_id(session.get('payment_intent'))
        or payment.get('status') != 'succeeded' or payment.get('currency') != 'usd'
        or payment.get('amount_received') != PACKAGE_AMOUNT
        or object_id(payment.get('customer')) != customer_id):
        return False
    items = session.get('line_items') or {}
    lines = items.get('data') or []
    charge = payment.get('latest_charge') or {}
    return (not items.get('has_more') and len(lines) == 1
            and lines[0].get('quantity') == 1
            and object_id(lines[0].get('price')) == expected_price
            and hasattr(charge, 'get') and charge.get('paid') is True
            and not charge.get('refunded') and charge.get('amount_refunded') == 0
            and not charge.get('disputed'))


def with_packages(access, summary):
    available, allocated = int(summary.get('available', 0)), int(summary.get('allocated', 0))
    result = {**access, 'packages_available': available, 'packages_allocated': allocated,
              'packages_ready': int(summary.get('ready',0)), 'packages_downloaded': int(summary.get('downloaded',0))}
    if not result.get('allowed') and (available or allocated):
        result.update(allowed=True, access_type='package', plan_id=PACKAGE_PLAN, plan=PACKAGE_LABEL,
                      message='Access is limited to purchased loan packages.')
    return result


def active_beta_grant(row, now=None):
    """An explicit non-revoked, non-expired grant; malformed dates fail closed."""
    if not row or row.get('revoked_at'):
        return False
    if row.get('expires_at') is None:
        return True
    try:
        timestamp = datetime.fromisoformat(str(row['expires_at']).replace('Z', '+00:00'))
        if timestamp.tzinfo is None:
            return False
        return timestamp > (now or datetime.now(timezone.utc))
    except (ValueError, TypeError, OverflowError):
        return False


def recognized_plan(subscription, prices):
    """Only a genuine, configured price on this customer's subscription counts."""
    subscription = stripe_data(subscription)
    items = subscription.get('items') or {}
    for item in items.get('data', []):
        price = item.get('price') or {}
        if hasattr(price, 'get') and price.get('id') in prices:
            return prices[price['id']]
    return None


def subscription_grants_access(subscription, prices):
    # No implicit free Stripe trial: beta access has its own admin grant.
    # Active alone is insufficient when the initial/latest invoice is unsettled.
    subscription = stripe_data(subscription)
    if subscription.get('status') != 'active' or not recognized_plan(subscription, prices):
        return False
    invoice = subscription.get('latest_invoice')
    return hasattr(invoice, 'get') and invoice.get('status') == 'paid'


def subscription_period(subscription, prices, now=None):
    """Support Stripe item-level periods and the older subscription-level fields."""
    subscription = stripe_data(subscription)
    for item in (subscription.get('items') or {}).get('data',[]):
        pid = object_id(item.get('price'))
        if pid not in prices:
            continue
        start = item.get('current_period_start', subscription.get('current_period_start'))
        end = item.get('current_period_end', subscription.get('current_period_end'))
        if not isinstance(start,int) or not isinstance(end,int):
            return None
        now = time.time() if now is None else now
        if not start <= now < end or end-start > 32*86400:
            return None
        return (datetime.fromtimestamp(start,timezone.utc).isoformat(),
                datetime.fromtimestamp(end,timezone.utc).isoformat())
    return None


def entitlement(mode, beta, subscriptions, prices):
    # Beta-only mode disables Stripe, but never unlocks uninvited accounts.
    if mode == 'beta':
        subscriptions = []
    # A successfully paid upgrade takes precedence over complimentary access.
    # An owner-controlled grant persists until explicitly revoked; a canceled
    # paid subscription can fall back to that grant while it remains active.
    for sub in subscriptions:
        if subscription_grants_access(sub, prices):
            plan_id, label = recognized_plan(sub, prices)
            period = subscription_period(sub, prices)
            if not period:
                continue
            return {'allowed': True, 'access_type': 'paid', 'mode': mode,
                    'plan_id': plan_id, 'plan': label, 'beta_grant_active': bool(beta),
                    'message': 'Active paid subscription.', 'period_start':period[0], 'period_end':period[1],
                    'monthly_limit':MONTHLY_LIMITS[plan_id]}
    if beta:
        return {'allowed': True, 'access_type': 'beta', 'mode': mode,
                'plan_id': BETA_PLAN['id'], 'plan': BETA_PLAN['label'],
                'beta_grant_active': True, 'message': 'Approved complimentary Beta subscription.'}
    return {'allowed': False, 'access_type': 'subscription_required', 'mode': mode,
            'plan_id': None, 'plan': None, 'beta_grant_active': False,
            'message': 'Choose a subscription or manage existing billing to access the workspace.'}


def register_billing(app, db, require_auth):
    """Register public webhook and authenticated billing routes, return an access resolver."""
    cache = OrderedDict()
    lock = threading.Lock()
    public_price_cache = {}

    def invalidate(uid=None, customer=None):
        with lock:
            for k, entry in list(cache.items()):
                if (uid is not None and k[1] == uid) or (customer is not None and entry[2] == customer):
                    cache.pop(k, None)

    def cached(m, uid):
        key = (m, uid)
        with lock:
            entry = cache.get(key)
            if entry and entry[1].get('access_type') != 'beta' and time.monotonic() - entry[0] < ACCESS_CACHE_SECONDS:
                if entry[1].get('period_end') and datetime.fromisoformat(entry[1]['period_end']) <= datetime.now(timezone.utc):
                    cache.pop(key,None)
                    return None
                cache.move_to_end(key)
                return dict(entry[1])
            cache.pop(key, None)
        return None

    def remember(m, uid, access, cid=None):
        with lock:
            cache[(m, uid)] = (time.monotonic(), dict(access), cid)
            cache.move_to_end((m, uid))
            while len(cache) > CACHE_MAX:
                cache.popitem(last=False)
        return access

    def setup(*, checkout=False):
        m = billing_mode()
        if m == 'beta':
            raise ValueError('Paid billing is disabled in invite-only beta mode.')
        if stripe is None:
            raise ValueError('Stripe dependency is missing.')
        key = os.getenv('STRIPE_SECRET_KEY', '').strip()
        if not key.startswith((f'sk_{m}_', f'rk_{m}_')):
            raise ValueError('Stripe secret key does not match the billing mode.')
        # This switch governs new sales only; never prevent existing subscribers
        # from checking entitlement or opening the portal to cancel.
        if checkout and m == 'live' and os.getenv('ZAPDOCS_ENABLE_LIVE_CHARGES', '').lower() != 'true':
            raise ValueError('Live checkout has not been enabled.')
        if m == 'test' and os.getenv('ZAPDOCS_ENABLE_TEST_ACCESS', '').lower() != 'true':
            raise ValueError('Test billing requires an explicitly enabled staging environment.')
        stripe.api_key = key
        base = os.getenv('ZAPDOCS_APP_URL', 'https://zapdocs.app').strip().rstrip('/')
        parsed = urlsplit(base)
        localhost = parsed.hostname in ('localhost', '127.0.0.1')
        if (not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment
                or parsed.path not in ('', '/') or not (
                    parsed.scheme == 'https' or (m == 'test' and localhost and parsed.scheme == 'http'))):
            raise ValueError('Invalid application URL.')
        return m, base + '/app?settings=billing'

    def claim_invitation(uid):
        # Supabase verifies the confirmed email and atomically redeems a pending
        # administrator invitation. Never trust user-editable metadata.
        result = db.rpc('zapdocs_claim_beta', {'p_user_id':str(uid)}).execute().data
        if result not in ('redeemed', 'not_invited', 'unverified', 'existing_inactive'):
            raise ValueError('Invitation verification unavailable.')
        if result == 'redeemed':
            invalidate(uid=str(uid))
        return result

    def beta_grant(uid):
        rows = (db.table('billing_beta_grants').select('expires_at,revoked_at')
                .eq('user_id', uid).limit(1).execute().data or [])
        row = rows[0] if rows else None
        return active_beta_grant(row), row

    def account(m, uid, create=False):
        rows = (db.table('billing_customers').select('stripe_customer_id')
                .eq('user_id', uid).eq('mode', m).limit(1).execute().data or [])
        if rows:
            return rows[0]['stripe_customer_id']
        if not create:
            return None
        c = stripe.Customer.create(metadata={'zapdocs_user_id': uid},
                                   idempotency_key=f'zapdocs-customer-{m}-{uid}')
        db.table('billing_customers').upsert(
            {'user_id': uid, 'mode': m, 'stripe_customer_id': c.id},
            on_conflict='user_id,mode').execute()
        return c.id

    def subscriptions(cid):
        if not cid:
            return []
        return [s for s in stripe.Subscription.list(
            customer=cid, status='all', limit=100,
            expand=['data.latest_invoice']).auto_paging_iter() if s.status not in TERMINAL]

    def price_info():
        out = []
        for pid, (code, label) in configured_prices().items():
            p = stripe_data(stripe.Price.retrieve(pid))
            recurring = p.get('recurring') or {}
            if (not p.get('active') or p.get('type') != 'recurring' or p.get('currency') != 'usd'
                    or recurring.get('interval') != 'month' or recurring.get('interval_count') != 1
                    or not isinstance(p.get('unit_amount'), int) or p['unit_amount'] <= 0 or p.get('billing_scheme') != 'per_unit'
                    or recurring.get('usage_type') != 'licensed'):
                raise ValueError('Configure active, fixed USD monthly Stripe prices.')
            out.append({'id': code, 'label': label, 'amount': p['unit_amount'], 'price_id': pid, 'billing_type': 'subscription', 'monthly_limit': MONTHLY_LIMITS[code]})
        pid = package_price_id()
        if pid:
            p = stripe_data(stripe.Price.retrieve(pid))
            if (not p.get('active') or p.get('type') != 'one_time' or p.get('currency') != 'usd'
                    or p.get('unit_amount') != PACKAGE_AMOUNT or p.get('billing_scheme') != 'per_unit'):
                raise ValueError('Pay As You Go requires an active, one-time $99 USD Stripe price.')
            out.append({'id': PACKAGE_PLAN, 'label': PACKAGE_LABEL, 'amount': PACKAGE_AMOUNT,
                        'price_id': pid, 'billing_type': 'payment'})
        return out

    def package_summary(m, uid):
        summary = db.rpc('package_access_summary', {'p_mode':m, 'p_user_id':uid}).execute().data
        if not isinstance(summary, dict):
            raise ValueError('Package migration is missing or unavailable.')
        return summary

    def with_usage(access, uid):
        if access.get('access_type') != 'paid':
            return access
        usage = db.rpc('subscription_package_summary', {
            'p_user_id':uid, 'p_mode': access['mode'], 'p_plan': access['plan_id'],
            'p_period_start': access['period_start'], 'p_period_end': access['period_end'],
        }).execute().data
        if not isinstance(usage,dict) or usage.get('limit') != MONTHLY_LIMITS[access['plan_id']]:
            raise ValueError('Subscription usage migration is missing or unavailable.')
        used = int(usage.get('used',0))
        return {**access,'monthly_used':used,'monthly_remaining':max(0,usage['limit']-used)}

    def resolve_access(uid, *, force=False):
        uid = str(uid)
        m = billing_mode()
        if force:
            claim_invitation(uid)
        beta, row = beta_grant(uid)
        if m == 'beta':
            answer = entitlement(m, beta, [], {})
            if beta:
                answer['beta_expires_at'] = row.get('expires_at')
            return answer
        summary = package_summary(m, uid)
        try:
            answer = None if force or beta else cached(m, uid)
            if answer is None:
                cid = account(m, uid)
                if cid:
                    setup()
                    answer = entitlement(m, beta, subscriptions(cid), configured_prices())
                else:
                    answer = entitlement(m, beta, [], {})
                if not beta:
                    remember(m, uid, answer, cid)
        except Exception as exc:
            answer = entitlement(m, beta, [], {})
            if not beta and not (summary.get('available') or summary.get('allocated')):
                raise
            app.logger.warning('Subscription verification unavailable: %s', type(exc).__name__)
            answer['paid_status_unavailable'] = True
        if beta:
            answer = {**answer, 'beta_expires_at': row.get('expires_at')}
        return with_usage(with_packages(answer, summary), uid)

    def fulfill_package(mode, session_id, expected_uid=None):
        # Fetch the session and its current PaymentIntent + charge from Stripe.
        if not isinstance(session_id,str) or not session_id.startswith('cs_'):
            return False
        m, _ = setup()
        if m != mode:
            return False
        session = stripe_data(stripe.checkout.Session.retrieve(session_id, expand=['line_items']))
        uid = session.get('client_reference_id')
        if not isinstance(uid,str) or (expected_uid is not None and uid != expected_uid):
            return False
        try:
            uid = str(uuid.UUID(uid))
        except (ValueError,TypeError):
            return False
        cid = account(m, uid)
        if not cid or object_id(session.get('customer')) != cid:
            return False
        pi = object_id(session.get('payment_intent'))
        if not pi:
            return False
        payment = stripe.PaymentIntent.retrieve(pi, expand=['latest_charge'])
        if not valid_package_payment(session, payment, m, package_price_id(), uid, cid):
            return False
        result = db.rpc('record_package_credit', {
            'p_mode':m, 'p_session_id':session_id, 'p_payment_intent_id':pi, 'p_user_id':uid,
        }).execute().data
        if result is not True:
            return False
        invalidate(uid=uid)
        return True


    def failure(exc):
        app.logger.warning('Billing operation failed: %s', type(exc).__name__)
        return jsonify(error='Billing is unavailable or not configured correctly. Please contact ZapDocs support.'), 503

    @app.get('/api/billing/plans')
    def public_plans():
        """Publish only display prices, never customer information or secrets."""
        try:
            m = billing_mode()
            if m == 'beta':
                return jsonify(mode=m, checkout_enabled=False, plans=[], beta_plan=BETA_PLAN)
            setup()
            cache_key = (m, tuple(configured_prices().items()), package_price_id())
            # Cache public Stripe price lookups to reduce redundant API traffic.
            with lock:
                cached_prices = public_price_cache.get(cache_key)
            if cached_prices and time.monotonic() - cached_prices[0] < 60:
                plans = cached_prices[1]
            else:
                plans = [{k: v for k, v in p.items() if k != 'price_id'} for p in price_info()]
                with lock:
                    public_price_cache.clear()
                    public_price_cache[cache_key] = (time.monotonic(), plans)
            enabled = m == 'test' or (m == 'live' and os.getenv('ZAPDOCS_ENABLE_LIVE_CHARGES', '').lower() == 'true')
            return jsonify(mode=m, checkout_enabled=enabled, plans=plans, beta_plan=BETA_PLAN)
        except Exception as exc:
            return failure(exc)

    @app.get('/api/billing/access')
    @require_auth
    def billing_access():
        try:
            return jsonify(resolve_access(g.user_id, force=True))
        except Exception as exc:
            return failure(exc)

    @app.get('/api/billing/status')
    @require_auth
    def billing_status():
        uid = str(g.user_id)
        try:
            m = billing_mode()
            claim_invitation(uid)
            is_beta, grant = beta_grant(uid)
            if m == 'beta':
                access = entitlement(m, is_beta, [], {})
                if is_beta:
                    access['beta_expires_at'] = grant.get('expires_at')
                return jsonify(access=access, mode=m,
                               plans=[], subscriptions=[], invoices=[], has_customer=False,
                               checkout_enabled=False, beta_plan=BETA_PLAN)
            summary = package_summary(m, uid)
            # Free testers should not need configured Stripe to read their beta grant.
            try:
                m, _ = setup()
                cid = account(m, uid)
                raw_subs = subscriptions(cid)
                access = entitlement(m, is_beta, raw_subs, configured_prices())
                if is_beta:
                    access['beta_expires_at'] = grant.get('expires_at')
                if not is_beta:
                    remember(m, uid, access, cid)
                access = with_usage(with_packages(access, summary), uid)
                subs = [{'status': s.status,
                         'plan': (recognized_plan(s, configured_prices()) or ('', 'Stripe subscription'))[1],
                         'cancel_at_period_end': bool(s.cancel_at_period_end)}
                        for s in raw_subs]
                # Display lookups must not downgrade an already-verified paid plan.
                pricing_unavailable = False
                try:
                    plans = price_info()
                except Exception as exc:
                    app.logger.warning('Billing plan display unavailable: %s', type(exc).__name__)
                    plans, pricing_unavailable = [], True
                invoices, invoices_unavailable = [], False
                if cid:
                    try:
                        for invoice in stripe.Invoice.list(customer=cid, limit=12).data:
                            invoices.append({'id': invoice.id, 'number': invoice.number,
                                             'status': invoice.status, 'total': invoice.total,
                                             'currency': invoice.currency, 'created': invoice.created,
                                             'url': invoice.hosted_invoice_url})
                    except Exception as exc:
                        app.logger.warning('Invoice history unavailable: %s', type(exc).__name__)
                        invoices, invoices_unavailable = [], True
                enabled = (m == 'test' or os.getenv('ZAPDOCS_ENABLE_LIVE_CHARGES','').lower() == 'true')
                return jsonify(mode=m, access=access,
                               plans=[{k:v for k,v in p.items() if k != 'price_id'} for p in plans],
                               subscriptions=subs, invoices=invoices, has_customer=bool(cid),
                               checkout_enabled=bool(enabled and plans), beta_plan=BETA_PLAN,
                               pricing_unavailable=pricing_unavailable, invoices_unavailable=invoices_unavailable)
            except Exception:
                if is_beta or summary.get('available') or summary.get('allocated'):
                    fallback = with_packages(entitlement(m, is_beta, [], {}), summary)
                    if is_beta:
                        fallback['beta_expires_at'] = grant.get('expires_at')
                    fallback['paid_status_unavailable'] = True
                    return jsonify(mode=m, access=fallback,
                                   plans=[], subscriptions=[], invoices=[], has_customer=False,
                                   checkout_enabled=False, beta_plan=BETA_PLAN,
                                   pricing_unavailable=True, invoices_unavailable=True)
                raise
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/checkout')
    @require_auth
    def billing_checkout():
        try:
            if billing_mode() == 'beta':
                return jsonify(error='Paid checkout is disabled in invite-only beta mode.'), 403
            uid = str(g.user_id)
            # Beta users can voluntarily upgrade just like other signed-in users.
            data = request.get_json(silent=True)
            if not isinstance(data, dict):
                return jsonify(error='Invalid request.'), 400
            if not isinstance(data.get('plan'), str) or data['plan'] not in {*PLANS, PACKAGE_PLAN}:
                return jsonify(error='Select an available paid plan or package. Beta is invite-only.'), 400
            m, return_url = setup(checkout=True)
            plan = next((p for p in price_info() if p['id'] == data.get('plan')), None)
            if not plan:
                return jsonify(error='Select an available subscription.'), 400
            # A database-backed lease serializes checkout across Railway workers.
            # The random token prevents an expired lease holder from unlocking
            # another worker's newer lease.
            token = str(uuid.uuid4())
            reserved = db.rpc('reserve_billing_checkout', {
                'p_user_id': uid, 'p_mode': m, 'p_token': token,
            }).execute().data
            if reserved is not True:
                return jsonify(error='Checkout is already being prepared. Please try again shortly.'), 409
            try:
                cid = account(m, uid, create=True)
                if subscriptions(cid):
                    return jsonify(error='An existing subscription must be managed in the billing portal.'), 409
                if plan['billing_type'] == 'payment' and beta_grant(uid)[0]:
                    return jsonify(error='Your approved Beta membership already includes workspace access.'), 409
                for session in stripe.checkout.Session.list(
                        customer=cid, status='open', limit=100).auto_paging_iter():
                    if session.mode in ('subscription', 'payment') and session.url:
                        if stripe_data(getattr(session, 'metadata', None)).get('plan') == plan['id']:
                            return jsonify(url=session.url)
                        return jsonify(error='Another checkout is open. Complete it or wait for it to expire.'), 409
                # The lease plus existing-session checks prevent ordinary duplicate
                # creation; Stripe idempotency also protects request retries.
                checkout_mode = plan['billing_type']
                params = dict(customer=cid, mode=checkout_mode,
                    line_items=[{'price':plan['price_id'], 'quantity':1}],
                    allowed_payment_method_types=['card'],
                    # Use standard Stripe Checkout for our direct billing and invoices.
                    managed_payments={'enabled': False},
                    success_url=return_url + '&checkout=success' +
                        ('&package_session_id={CHECKOUT_SESSION_ID}' if checkout_mode == 'payment' else ''),
                    cancel_url=return_url + '&checkout=cancelled',
                    client_reference_id=uid, metadata={'plan':plan['id']},
                    idempotency_key=f'zapdocs-checkout-{m}-{cid}-{token}')
                if checkout_mode == 'subscription':
                    # Only subscriptions support discounts; one-time packages retain the exact $99 verification.
                    params['allow_promotion_codes'] = True
                    params['payment_method_collection'] = 'if_required'
                    params['subscription_data'] = {'metadata': {'zapdocs_user_id':uid, 'plan':plan['id']}}
                else:
                    params['payment_intent_data'] = {'metadata': {'zapdocs_user_id':uid, 'plan':PACKAGE_PLAN}}
                    # Provide a one-time invoice/receipt in billing history.
                    params['invoice_creation'] = {'enabled':True}
                s = stripe.checkout.Session.create(**params)
                invalidate(uid=uid)
                return jsonify(url=s.url)
            finally:
                try:
                    db.rpc('release_billing_checkout', {
                        'p_user_id': uid, 'p_mode': m, 'p_token': token,
                    }).execute()
                except Exception:
                    app.logger.warning('Checkout lease release failed; lease will expire automatically.')
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/confirm-package')
    @require_auth
    def confirm_package():
        try:
            data = request.get_json(silent=True)
            if not isinstance(data,dict):
                return jsonify(error='Invalid request.'),400
            if not fulfill_package(billing_mode(), data.get('session_id'), str(g.user_id)):
                return jsonify(error='Package payment is not verified yet. Refresh billing or contact ZapDocs.'),409
            return jsonify(verified=True)
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/portal')
    @require_auth
    def billing_portal():
        try:
            if billing_mode() == 'beta':
                return jsonify(error='Billing portal is disabled in invite-only beta mode.'), 403
            m, return_url = setup()
            cid = account(m, str(g.user_id))
            if not cid:
                return jsonify(error='No billing account yet. Start a subscription first.'), 404
            s = stripe.billing_portal.Session.create(customer=cid, return_url=return_url)
            return jsonify(url=s.url)
        except Exception as exc:
            return failure(exc)

    @app.post('/api/billing/webhook')
    def billing_webhook():
        secret = os.getenv('STRIPE_WEBHOOK_SECRET', '').strip()
        webhook_mode = os.getenv('STRIPE_WEBHOOK_MODE', '').strip().lower()
        if stripe is None or not secret.startswith('whsec_') or webhook_mode not in ('test', 'live'):
            return jsonify(error='Webhook not configured.'), 503
        signature = request.headers.get('Stripe-Signature', '')
        if not signature:
            return jsonify(error='Missing Stripe signature.'), 400
        try:
            event = stripe_data(stripe.Webhook.construct_event(request.get_data(cache=True), signature, secret))
        except (ValueError, stripe.SignatureVerificationError):
            return jsonify(error='Invalid webhook payload or signature.'), 400
        if event.get('livemode') is not (webhook_mode == 'live'):
            return jsonify(error='Webhook environment mismatch.'), 400
        supported = {
            'checkout.session.completed', 'checkout.session.async_payment_succeeded',
            'checkout.session.async_payment_failed', 'customer.subscription.created',
            'customer.subscription.updated', 'customer.subscription.deleted',
            'invoice.paid', 'invoice.payment_failed', 'invoice.voided',
            'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed',
        }
        event_type = event.get('type')
        if event_type not in supported:
            return jsonify(received=True, ignored=True), 200
        try:
            obj = event['data']['object']
            customer = obj.get('customer')
            if not isinstance(customer, str):
                customer = None
            if (event_type in ('checkout.session.completed','checkout.session.async_payment_succeeded')
                    and obj.get('mode') == 'payment'
                    and (obj.get('metadata') or {}).get('plan') == PACKAGE_PLAN
                    and obj.get('payment_status') == 'paid'):
                if not fulfill_package(webhook_mode, obj.get('id')):
                    # Invalid or reversed payments must not create a credit.
                    # Retry so mapping/configuration failures are visible.
                    return jsonify(error='Package payment not verified.'),409
            if event_type in ('charge.refunded','charge.dispute.created'):
                pi = object_id(obj.get('payment_intent'))
                if not pi and event_type == 'charge.dispute.created' and object_id(obj.get('charge')):
                    setup()
                    charge = stripe_data(stripe.Charge.retrieve(object_id(obj.get('charge'))))
                    pi = object_id(charge.get('payment_intent'))
                if pi:
                    db.rpc('reverse_package_credit', {'p_mode':webhook_mode,'p_payment_intent_id':pi}).execute()
            db.table('billing_webhook_events').upsert({
                'mode': webhook_mode, 'stripe_event_id': event['id'],
                'event_type': event_type, 'stripe_object_id': obj.get('id'),
                'stripe_customer_id': customer, 'stripe_created': event['created'],
            }, on_conflict='mode,stripe_event_id', ignore_duplicates=True).execute()
            # Invalidate this worker; any other worker rechecks Stripe within 15s.
            # Do not trust event ordering or grant access from a webhook/URL.
            if customer:
                invalidate(customer=customer)
        except Exception as exc:
            return failure(exc)
        return jsonify(received=True), 200

    return resolve_access
