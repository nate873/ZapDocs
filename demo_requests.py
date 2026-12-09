"""Public demo lead endpoint; register with register_demo_requests(app, _db)."""
import json
import base64
from pathlib import Path
import os
import re
from html import escape
from email.utils import parseaddr, formataddr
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


# ==========================================
# CUSTOMER EMAIL: EDIT YOUR WORDING HERE
# ==========================================
CUSTOMER_EMAIL_SUBJECT = 'ZapDocs | Product Information & Demonstration'
SIGNATURE_NAME = 'Nate Waldstein'
SIGNATURE_TITLE = 'CEO'
SIGNATURE_COMPANY = 'ZapDocs'
SIGNATURE_ADDRESS = '600 Sandtree Dr, #210B'
SIGNATURE_CITY = 'Palm Beach Gardens, FL'
SIGNATURE_PHONE = '818-805-6233'
SIGNATURE_PHONE_TEL = '+18188056233'
SIGNATURE_EMAIL = 'nate@zapdocs.app'
WEBSITE_URL = 'https://zapdocs.app'
PRODUCT_POINTS = (
    'ZapDocs is an online loan document preparation platform designed for business-purpose private lending.',
    'We support document preparation for California, Florida, and Tennessee.',
    'Depending on the state and transaction, the platform can generate promissory notes, mortgages, deeds of trust, guaranties, servicing agreements, and supporting loan documents.',
    'You can save loan information and reuse lender, trustee, and servicing profiles across transactions.',
    'Our goal is to simplify the document preparation process and reduce the time and cost involved in closing loans.',
)
INTRO = ('Thank you for your interest in ZapDocs. I would be happy to provide you with '
         'some additional information about our platform.')
INTAKE_FILENAME = 'ZapDocs_New_Client_Intake_Form.pdf'
INFORMATION_FILENAME = 'ZapDocs_Information_Guide.pdf'
PRICING_FILENAME = 'ZapDocs_Pricing_and_FAQ.pdf'
ATTACHMENT_DIR = Path(__file__).resolve().parent
ATTACHMENT_NAMES = (INFORMATION_FILENAME, PRICING_FILENAME, INTAKE_FILENAME)
ATTACHMENT_LABELS = {
    INFORMATION_FILENAME: 'ZapDocs Information Guide',
    PRICING_FILENAME: 'ZapDocs Pricing & FAQ Guide',
}
MAX_PDF_BYTES = 5 * 1024 * 1024
ONBOARDING_WITH_FORM = ('If you are ready to move forward with onboarding, please complete the attached '
                        'ZapDocs New Client Intake Form. You can fill it out electronically, save the PDF, '
                        'and return it by replying to this email. We can then begin preparing your license agreement.')
ONBOARDING_FALLBACK = ('If you are ready to move forward with onboarding, please reply with your company’s '
                       'exact legal name, state of organization, and business mailing address. '
                       'We can then begin preparing your license agreement.')


def _customer_attachments(app):
    """Load only the three fixed public-facing PDFs shipped with the backend."""
    attachments = []
    for filename in ATTACHMENT_NAMES:
        try:
            with (ATTACHMENT_DIR / filename).open('rb') as pdf:
                data = pdf.read(MAX_PDF_BYTES + 1)
            if not data.startswith(b'%PDF-') or len(data) > MAX_PDF_BYTES:
                raise ValueError('Invalid or oversized PDF')
            attachments.append({'filename': filename,
                                'content': base64.b64encode(data).decode('ascii')})
        except (OSError, ValueError):
            app.logger.warning('ZapDocs email attachment unavailable: %s', filename)
    return attachments


def _safe_https_url(value):
    value = (value or '').strip()
    try:
        parsed = urlsplit(value)
        if (parsed.scheme != 'https' or not parsed.hostname or parsed.username
                or parsed.password or any(c.isspace() or ord(c) < 32 for c in value)):
            return ''
        return value
    except ValueError:
        return ''


def _confirm_customer(app, db, row):
    """Send a normal correspondence-style email with a booking link and signature."""
    key = os.getenv('RESEND_API_KEY', '').strip()
    configured_sender = os.getenv('DEMO_FROM_EMAIL', '').strip()
    reply_to = os.getenv('DEMO_NOTIFY_EMAIL', '').strip()
    if not all((key, configured_sender, reply_to)):
        return

    # Force the customer-facing display name, while keeping the verified address.
    _, sender_address = parseaddr(configured_sender)
    if not EMAIL.fullmatch(sender_address):
        app.logger.warning('Invalid DEMO_FROM_EMAIL configuration.')
        return
    sender = formataddr(('ZapDocs', sender_address))
    booking_url = _safe_https_url(os.getenv('DEMO_BOOKING_URL', ''))
    logo_url = _safe_https_url(os.getenv('DEMO_LOGO_URL', '') or WEBSITE_URL + '/zapdocslogo.png')
    video_url = _safe_https_url(os.getenv('DEMO_VIDEO_URL', ''))
    pricing_url = _safe_https_url(os.getenv('DEMO_PRICING_URL', '') or WEBSITE_URL + '/pricing')

    # Only a short, name-shaped greeting is echoed from the public form.
    # Never relay the submitted company, message, or links to the recipient.
    first_name = (row.get('first_name') or '').strip()
    if not (1 <= len(first_name) <= 40 and first_name[0].isalpha()
            and all(c.isalpha() or c in " -'’" for c in first_name)):
        first_name = 'there'

    resources = [('ZapDocs Pricing', pricing_url)] if pricing_url else []
    if video_url:
        resources.append(('Recorded ZapDocs Demonstration', video_url))
    if booking_url:
        schedule_intro = ('If you would like to see the platform in action, you can use the link '
                          'below to select a date and time for a complimentary 30-minute demonstration:')
        schedule_text = schedule_intro + '\n\nSchedule a Live ZapDocs Demonstration: ' + booking_url
        schedule_html = ('<p>' + escape(schedule_intro) + '</p><p><a href="'
                         + escape(booking_url, quote=True) + '" style="color:#1155cc;">'
                         'Schedule a Live ZapDocs Demonstration</a></p>')
    else:
        app.logger.warning('DEMO_BOOKING_URL missing or invalid; sending manual scheduling instructions.')
        schedule_text = 'If you would like a live demonstration, please reply with a few dates and times that work for you.'
        schedule_html = '<p>' + escape(schedule_text) + '</p>'

    resource_text = ''
    resource_html = ''
    if resources:
        resource_text = ('You can also find more information here:\n' + '\n'.join(
            label + ': ' + url for label, url in resources) + '\n\n')
        resource_html = '<p>You can also find more information here:</p><p>' + '<br>'.join(
            '<a href="' + escape(url, quote=True) + '" style="color:#1155cc;">' + escape(label) + '</a>'
            for label, url in resources) + '</p>'

    attachments = _customer_attachments(app)
    attached_names = {item['filename'] for item in attachments}
    onboarding = ONBOARDING_WITH_FORM if INTAKE_FILENAME in attached_names else ONBOARDING_FALLBACK

    guide_labels = [ATTACHMENT_LABELS[name] for name in ATTACHMENT_NAMES
                    if name in attached_names and name in ATTACHMENT_LABELS]
    guide_text = ''
    guide_html = ''
    if guide_labels:
        guide_intro = 'I have also attached the following material for your review:'
        guide_text = guide_intro + '\n' + '\n'.join('- ' + label for label in guide_labels) + '\n\n'
        guide_html = '<p>' + escape(guide_intro) + '</p><ul>' + ''.join(
            '<li>' + escape(label) + '</li>' for label in guide_labels) + '</ul>'
    closing = 'Please feel free to reach out if you have any questions.'
    text = (f'Hi {first_name},\n\n' + INTRO + '\n\nA few key points about ZapDocs:\n'
            + '\n'.join('- ' + point for point in PRODUCT_POINTS) + '\n\n'
            + guide_text + resource_text + schedule_text + '\n\n' + onboarding + '\n\n' + closing
            + '\n\nThank you,\n\n' + '\n'.join((SIGNATURE_NAME, SIGNATURE_TITLE + ' | ' + SIGNATURE_COMPANY,
                SIGNATURE_ADDRESS, SIGNATURE_CITY, 'Phone: ' + SIGNATURE_PHONE,
                SIGNATURE_EMAIL, WEBSITE_URL))
            + '\n\nThis is an automated response to a demo request. '
            'If you did not submit one, you can disregard this email.')

    logo_html = ''
    if logo_url:
        logo_html = ('<td style="vertical-align:middle;padding:4px 16px 4px 0;">'
                     '<img src="' + escape(logo_url, quote=True) + '" alt="ZapDocs" '
                     'width="145" style="display:block;width:145px;max-width:145px;height:auto;border:0;"></td>')
    signature_style = 'padding-left:14px;border-left:3px solid #302dfb;' if logo_html else ''
    html = ('<!doctype html><html><body style="margin:0;font-family:Arial,sans-serif;'
            'font-size:14px;line-height:1.55;color:#222;">'
            '<p>Hi ' + escape(first_name) + ',</p><p>' + escape(INTRO) + '</p>'
            '<p>A few key points about ZapDocs:</p><ul>'
            + ''.join('<li>' + escape(point) + '</li>' for point in PRODUCT_POINTS) + '</ul>'
            + guide_html + resource_html + schedule_html + '<p>' + escape(onboarding) + '</p><p>'
            + escape(closing) + '</p><p>Thank you,</p>'
            '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            + logo_html + '<td style="vertical-align:middle;' + signature_style + '">'
            '<strong style="font-size:15px;">' + escape(SIGNATURE_NAME) + '</strong><br>'
            + escape(SIGNATURE_TITLE + ' | ' + SIGNATURE_COMPANY) + '<br>'
            + escape(SIGNATURE_ADDRESS) + '<br>' + escape(SIGNATURE_CITY) + '<br>'
            'Phone: <a style="color:#1155cc;" href="tel:' + escape(SIGNATURE_PHONE_TEL, quote=True) + '">'
            + escape(SIGNATURE_PHONE) + '</a><br>'
            '<a style="color:#1155cc;" href="mailto:' + escape(SIGNATURE_EMAIL, quote=True) + '">'
            + escape(SIGNATURE_EMAIL) + '</a><br><a style="color:#1155cc;" href="' + WEBSITE_URL
            + '">zapdocs.app</a></td></tr></table>'
            '<p style="font-size:11px;color:#777;margin-top:22px;">This is an automated response to a demo request. '
            'If you did not submit one, you can disregard this email.</p></body></html>')

    body = {'from': sender, 'to': [row['email']], 'subject': CUSTOMER_EMAIL_SUBJECT,
            'reply_to': reply_to, 'text': text, 'html': html}
    if attachments:
        body['attachments'] = attachments
    status = 'failed'
    email_id = None
    try:
        req = Request('https://api.resend.com/emails', data=json.dumps(body).encode(),
                      headers={'Authorization': f'Bearer {key}', 'Content-Type': 'application/json',
                               'User-Agent': 'ZapDocs-Demo/1.6',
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
