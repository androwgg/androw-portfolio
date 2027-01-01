from odoo import http
from odoo.http import request


class ClinicScreen(http.Controller):
    """The waiting-room TV. It has no login, so it is opened by a secret link and shows numbers only."""

    def _doctor(self, token):
        doctor = request.env["clinic.doctor"].sudo().search([("screen_token", "=", token)], limit=1)
        return doctor.with_context(tz=doctor.env.company.partner_id.tz or "Africa/Cairo")

    @http.route("/clinic/screen/<string:token>", type="http", auth="public", methods=["GET"])
    def screen(self, token):
        doctor = self._doctor(token)
        if not doctor:
            raise request.not_found()
        return request.render("clinic_queue.screen", {"data": doctor._screen_data(), "token": token},
                              headers={"Cache-Control": "no-store", "X-Robots-Tag": "noindex"})

    @http.route("/clinic/screen/<string:token>/data", type="http", auth="public", methods=["GET"])
    def data(self, token):
        doctor = self._doctor(token)
        if not doctor:
            raise request.not_found()
        return request.make_json_response(doctor._screen_data(), headers={"Cache-Control": "no-store"})
