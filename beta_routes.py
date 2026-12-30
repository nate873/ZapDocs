"""Server-only beta administration. No client metadata can grant admin or Beta."""
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import g, jsonify, request


def admin_ids():
    """Only explicit Supabase account UUIDs in server environment are admins."""
    result = set()
    for value in os.getenv("ZAPDOCS_ADMIN_USER_IDS", "").split(","):
        if value.strip():
            try:
                result.add(str(uuid.UUID(value.strip())))
            except ValueError:
                # Fail closed if the admin allowlist is malformed.
                return set()
    return result


def end_date(value):
    """An optional YYYY-MM-DD date, interpreted as the start of that day UTC."""
    if value is None or value == "":
        return None
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("Choose a valid Beta end date.")
    dt = datetime.strptime(value, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    if dt <= datetime.now(timezone.utc):
        raise ValueError("Beta end date must be in the future (UTC).")
    return dt.isoformat()


def register_beta_routes(app, db, require_auth):
    def admin_only(handler):
        @require_auth
        @wraps(handler)
        def protected(*args, **kwargs):
            if str(g.user_id) not in admin_ids() or not getattr(g, "user_email_confirmed", False):
                return jsonify(error="Administrator access required."), 403
            return handler(*args, **kwargs)
        return protected

    def failure(exc):
        app.logger.warning("Beta administration failed: %s", type(exc).__name__)
        return jsonify(error="Beta administration unavailable. Check the database migration and server configuration."), 503

    def body():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            raise ValueError("Invalid request.")
        return data

    @app.after_request
    def beta_no_cache(response):
        if request.path.startswith("/api/admin/beta"):
            response.headers["Cache-Control"] = "no-store, private"
        return response

    @app.get("/api/admin/beta")
    @admin_only
    def beta_admin_list():
        try:
            result = db.rpc("zapdocs_beta_admin_list", {}).execute().data
            if not isinstance(result, dict):
                raise RuntimeError("Invalid admin result.")
            return jsonify(result)
        except Exception as exc:
            return failure(exc)

    @app.post("/api/admin/beta/invites")
    @admin_only
    def beta_admin_create():
        try:
            data = body()
            email = data.get("email", "")
            company = data.get("company_name", "")
            days = data.get("valid_days", 14)
            if not isinstance(email, str) or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email.strip()) or len(email.strip()) > 254:
                raise ValueError("Enter a valid invitation email.")
            if not isinstance(company, str) or len(company.strip()) > 200:
                raise ValueError("Company name is too long.")
            if type(days) is not int or not 1 <= days <= 90:
                raise ValueError("Invitation validity must be 1–90 days.")
            expires = end_date(data.get("beta_end_date"))
            deadline = datetime.now(timezone.utc) + timedelta(days=days)
            invite_id = db.rpc("zapdocs_create_beta_invite", {
                "p_actor": str(g.user_id), "p_email": email.strip().lower(),
                "p_company": company.strip(), "p_expires_at": deadline.isoformat(),
                "p_beta_expires_at": expires,
            }).execute().data
            invite_id = str(uuid.UUID(str(invite_id)))
            return jsonify(id=invite_id), 201
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        except Exception as exc:
            return failure(exc)

    @app.post("/api/admin/beta/invites/<uuid:invite_id>/revoke")
    @admin_only
    def beta_admin_revoke(invite_id):
        try:
            ok = db.rpc("zapdocs_revoke_beta_invite", {
                "p_actor": str(g.user_id), "p_invite": str(invite_id),
            }).execute().data
            return (jsonify(ok=True), 200) if ok is True else (jsonify(error="No pending invitation found."), 409)
        except Exception as exc:
            return failure(exc)

    @app.post("/api/admin/beta/members/<uuid:user_id>")
    @admin_only
    def beta_admin_member(user_id):
        try:
            data = body()
            action = data.get("action")
            if action not in ("revoke", "extend"):
                raise ValueError("Invalid membership action.")
            # Require explicit null for indefinite access; never infer it from omission.
            if action == "extend" and "beta_end_date" not in data:
                raise ValueError("Specify an end date or explicitly select no expiration.")
            expires = end_date(data.get("beta_end_date")) if action == "extend" else None
            ok = db.rpc("zapdocs_manage_beta_grant", {
                "p_actor": str(g.user_id), "p_user_id": str(user_id),
                "p_action": action, "p_expires_at": expires,
            }).execute().data
            return (jsonify(ok=True), 200) if ok is True else (jsonify(error="Beta membership not found."), 404)
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        except Exception as exc:
            return failure(exc)
