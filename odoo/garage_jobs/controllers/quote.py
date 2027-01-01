from odoo import http
from odoo.http import request

from ..models.garage_job import clean_name


class GarageQuote(http.Controller):

    def _job(self, token):
        job = request.env["garage.job"].sudo().search([("token", "=", token), ("state", "=", "waiting")], limit=1) if len(token) > 20 else None
        if not job:
            raise request.not_found()
        return job

    @http.route("/garage/quote/<string:token>", type="http", auth="public", methods=["GET"], sitemap=False)
    def show(self, token, **_kw):
        job = self._job(token)
        response = request.render("garage_jobs.quote_page", {"job": job, "lines": job.line_ids.filtered(lambda line: not line.answer), "missing": False})
        response.headers.update({"Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex", "Cache-Control": "no-store"})
        return response

    @http.route("/garage/quote/<string:token>", type="http", auth="public", methods=["POST"], sitemap=False)
    def answer(self, token, name="", **post):
        job = self._job(token)
        lines = job.line_ids.filtered(lambda line: not line.answer)
        name = clean_name(name)
        if not name:
            return request.render("garage_jobs.quote_page", {"job": job, "lines": lines, "missing": True})
        job._answer({line.id for line in lines if post.get(f"line_{line.id}")}, name)
        return request.render("garage_jobs.quote_thanks", {"job": job})
