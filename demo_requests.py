"""Public demo lead endpoint; register with register_demo_requests(app, _db)."""
import json
import os
import re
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
        return jsonify(ok=True, request_id=row['id']), 201
