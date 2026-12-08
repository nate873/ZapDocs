"""Public demo lead endpoint; register with register_demo_requests(app, _db)."""
import json
import os
import re
from html import escape
from urllib.parse import urlsplit
from datetime import datetime, timedelta, timezone
from urllib.request import Request, urlopen
from uuid import uuid4

from flask import jsonify, request

FIELDS = {
    'firstName': ('first_name', 80), 'lastName': ('last_name', 80),
    'email': ('email', 254), 'company': ('company', 120),
    'phone': ('phone', 40), 'interest': ('interest', 120),
    'volume': ('loan_volume', 40), 'message': ('message', 1000),
}
EMAIL = re.compile(r'[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+')


def _notify(app, db, row):
    key = os.getenv('RESEND_API_KEY', '').strip()
    sender = os.getenv('DEMO_FROM_EMAIL', '').strip()
    recipient = os.getenv('DEMO_NOTIFY_EMAIL', '').strip()
    if not all((key, sender, recipient)):
        return  # Request remains available in Supabase.
    message = '\n'.join(f'{label}: {row[field] or "Not provided"}' for label, field in (
        ('First name', 'first_name'), ('Last name', 'last_name'), ('Email', 'email'),
        ('Company', 'company'), ('Phone', 'phone'), ('Interest', 'interest'),
        ('Monthly loan volume', 'loan_volume'), ('Message', 'message'),
    ))
    body = {'from': sender, 'to': [recipient], 'subject': 'New ZapDocs demo request',
            'reply_to': row['email'], 'text': message}
    try:
        req = Request('https://api.resend.com/emails', data=json.dumps(body).encode(),
                      headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json',
                               'User-Agent': 'ZapDocs-Demo/1.0'}, method='POST')
        with urlopen(req, timeout=8) as response:
            result = json.load(response)
        db.table('demo_requests').update({'notification_status': 'sent',
                                            'notification_id': result.get('id')}).eq('id', row['id']).execute()
    except Exception:
        app.logger.warning('Demo request saved; notification failed (request ID %s).', row['id'])
        try:
            db.table('demo_requests').update({'notification_status': 'failed'}).eq('id', row['id']).execute()
        except Exception:
            app.logger.warning('Unable to update demo notification status.')


def _confirm_customer(app, db, row):
    """Send a fixed, branded acknowledgement (not an appointment confirmation)."""
    key = os.getenv('RESEND_API_KEY', '').strip()
    sender = os.getenv('DEMO_FROM_EMAIL', '').strip()
    reply_to = os.getenv('DEMO_NOTIFY_EMAIL', '').strip()
    if not all((key, sender, reply_to)):
        return

    # Booking link comes only from trusted server configuration, never form input.
    booking_url = os.getenv('DEMO_BOOKING_URL', '').strip()
    try:
        parsed = urlsplit(booking_url)
        if (parsed.scheme != 'https' or not parsed.hostname or parsed.username
                or parsed.password or any(c.isspace() or ord(c) < 32 for c in booking_url)):
            booking_url = ''
    except ValueError:
        booking_url = ''
    if booking_url:
        next_step_text = ('Please use the link below to select an available time for your '
                          'complimentary 30-minute online demonstration:\n' + booking_url)
        next_step_html = ('<p>Choose an available time for your complimentary 30-minute '
                          'online demonstration.</p><p style="margin:28px 0;">'
                          '<a href="' + escape(booking_url, quote=True) + '" '
                          'style="display:inline-block;background:#302dfb;color:#fff;'
                          'text-decoration:none;padding:14px 24px;border-radius:8px;'
                          'font-weight:bold;">Schedule your live demo &rarr;</a></p>'
                          '<p style="font-size:13px;color:#59627a;">If the button does not work, '
                          'copy this link into your browser:<br><a style="color:#302dfb;'
                          'overflow-wrap:anywhere;" href="' + escape(booking_url, quote=True) + '">' + escape(booking_url) + '</a></p>')
    else:
        app.logger.warning('DEMO_BOOKING_URL missing or invalid; sending manual scheduling instructions.')
        next_step_text = 'Please reply to this email with your preferred meeting times and time zone.'
        next_step_html = '<p>Please reply to this email with your preferred meeting times and time zone so we can arrange your demonstration.</p>'

    # Never relay arbitrary public form input into outbound confirmation emails.
    text = (
        'Thank you for your interest in ZapDocs!\n\n'
        'ZapDocs is an online loan document preparation platform designed for private lending teams. '
        'During your demonstration, we can show you how to organize transaction information, '
        'prepare state-specific document packages, reuse lending profiles and review pricing and beta access.\n\n'
        + next_step_text + '\n\n'
        'Your appointment is not booked until a time has been confirmed. '
        'If you have questions, simply reply to this email.\n\n'
        'Best,\nThe ZapDocs Team\nhttps://zapdocs.app\n\n'
        'If you did not request this demonstration, you can disregard this email.'
    )
    html = """<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Arial,sans-serif;color:#101031;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f6fb;"><tr><td align="center" style="padding:30px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e3e7f2;border-radius:16px;">
<tr><td style="padding:28px 32px 20px;border-bottom:1px solid #e3e7f2;font-size:26px;font-weight:bold;"><span style="color:#302dfb;">&#9889;</span> ZapDocs</td></tr>
<tr><td style="padding:32px;line-height:1.65;font-size:15px;">
<span style="display:inline-block;background:#e8edff;color:#302dfb;border-radius:20px;padding:5px 12px;font-size:12px;font-weight:bold;">LIVE PRODUCT DEMONSTRATION</span>
<h1 style="font-size:28px;line-height:1.25;margin:18px 0 12px;">Let&rsquo;s show you ZapDocs in action.</h1>
<p>Thank you for your interest in ZapDocs, an online loan document preparation platform built for private lending teams.</p>
<p>During your personalized walkthrough, we can show you how to:</p>
<ul style="padding-left:22px;"><li>Organize loan and transaction information in one workspace.</li><li>Prepare coordinated, state-specific loan document packages.</li><li>Reuse lender, trustee and servicing profiles.</li><li>Explore pricing, beta access and onboarding.</li></ul>
""" + next_step_html + """
<p>Your appointment is not booked until a time has been confirmed. If you have questions, simply reply to this email.</p>
<p>We look forward to learning more about your lending business.</p>
<p>Best,<br><strong>The ZapDocs Team</strong><br><a href="https://zapdocs.app" style="color:#302dfb;">zapdocs.app</a></p>
</td></tr><tr><td style="padding:20px 32px;background:#f8f9fd;font-size:12px;color:#59627a;line-height:1.6;">ZapDocs &bull; Private lending document software<br>If you did not request this demonstration, you can disregard this email.</td></tr>
</table></td></tr></table></body></html>"""
    body = {'from': sender, 'to': [row['email']],
            'subject': 'Schedule your personalized ZapDocs demonstration',
            'reply_to': reply_to, 'text': text, 'html': html}
    status = 'failed'
    email_id = None
    try:
        req = Request('https://api.resend.com/emails', data=json.dumps(body).encode(),
                      headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json',
                               'User-Agent': 'ZapDocs-Demo/1.1',
                               'Idempotency-Key': f"demo-confirmation/{row['id']}"}, method='POST')
        with urlopen(req, timeout=8) as response:
            result = json.load(response)
        email_id = result.get('id')
        if not email_id:
            raise ValueError('Missing email ID')
        status = 'sent'
    except Exception:
        app.logger.warning('Demo request saved; customer confirmation failed (request ID %s).', row['id'])
    try:
        db.table('demo_requests').update({'confirmation_status': status,
                                          'confirmation_id': email_id}).eq('id', row['id']).execute()
    except Exception:
        app.logger.warning('Unable to update customer confirmation status (request ID %s).', row['id'])


def register_demo_requests(app, db):
    @app.post('/api/demo-requests')
    def create_demo_request():
        if request.content_length is None or request.content_length > 16000:
            return jsonify(error='Request is too large or invalid.'), 413
        if not request.is_json:
            return jsonify(error='Expected a JSON request.'), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error='Invalid request.'), 400
        if data.get('website'):
            return jsonify(error='Unable to submit this request.'), 400
        row = {}
        for key, (column, max_length) in FIELDS.items():
            value = data.get(key, '')
            if not isinstance(value, str) or len(value) > max_length:
                return jsonify(error=f'Invalid {key}.'), 400
            row[column] = value.strip()
        if not row['first_name'] or not row['last_name'] or not EMAIL.fullmatch(row['email']):
            return jsonify(error='Please enter your name and a valid email address.'), 400
        row['email'] = row['email'].lower()
        row['id'] = str(uuid4())
        try:
            # Basic repeated-submission protection. Not a substitute for edge rate limiting / CAPTCHA.
            cutoff = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
            recent = (db.table('demo_requests').select('id').eq('email', row['email'])
                      .gte('created_at', cutoff).limit(3).execute())
            if len(recent.data or []) >= 3:
                return jsonify(error='Too many recent requests. Please try again later.'), 429
            db.table('demo_requests').insert(row).execute()
        except Exception:
            app.logger.warning('Unable to save demo request.')
            return jsonify(error='We could not save your request. Please try again later.'), 503
        _notify(app, db, row)
        _confirm_customer(app, db, row)
        return jsonify(ok=True, request_id=row['id']), 201
