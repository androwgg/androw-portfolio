from odoo import http
from odoo.exceptions import UserError
from odoo.http import request


class DriverPage(http.Controller):

    def _driver(self, token):
        driver = request.env["delivery.driver"].sudo().search([("token", "=", token)], limit=1) if len(token) > 20 else None
        if not driver:
            raise request.not_found()
        return driver

    def _page(self, driver, error=""):
        run = driver.run_ids.filtered(lambda run: run.state == "out")[:1]
        response = request.render("driver_cash.driver_page", {
            "driver": driver, "run": run, "error": error, "todo": run.parcel_ids.filtered(lambda parcel: parcel.state == "out"),
            "done": run.parcel_ids.filtered(lambda parcel: parcel.state != "out")})
        response.headers.update({"Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex", "Cache-Control": "no-store"})
        return response

    @http.route("/driver/<string:token>", type="http", auth="public", methods=["GET"], sitemap=False)
    def show(self, token, **_kw):
        return self._page(self._driver(token))

    @http.route("/driver/<string:token>/<int:parcel_id>", type="http", auth="public", methods=["POST"], sitemap=False)
    def report(self, token, parcel_id, result="", note="", **_kw):
        driver = self._driver(token)
        # only an order of this driver's own open run, whatever number is in the address
        parcel = driver.run_ids.filtered(lambda run: run.state == "out").parcel_ids.filtered(lambda parcel: parcel.id == parcel_id)
        if not parcel:
            raise request.not_found()
        try:
            parcel._report(result, note)
        except UserError as error:
            return self._page(driver, error.args[0])
        return request.redirect(f"/driver/{token}", code=303)
