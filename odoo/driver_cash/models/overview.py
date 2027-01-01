from odoo import _, api, fields, models


class DeliveryRun(models.Model):
    _inherit = "delivery.run"

    @api.model
    def desk_data(self):
        today = fields.Date.context_today(self)
        runs = self.search(["|", ("state", "=", "out"), ("date", "=", today)])
        returned = self.env["delivery.parcel"].search([("state", "=", "returned"), ("run_id.date", ">=", fields.Date.subtract(today, days=30))])
        why = {}
        for parcel in returned:
            why[parcel.note] = why.get(parcel.note, 0) + 1
        return {
            "runs": [{"id": run.id, "name": run.name, "driver": run.driver_id.name, "driver_id": run.driver_id.id, "phone": run.driver_id.phone or "",
                      "state": run.state, "due": run.cash_due, "limit": run.driver_id.cash_limit, "in": run.cash_in, "diff": run.difference, "open": run.open_count,
                      "parcels": [{"id": parcel.id, "customer": parcel.customer, "area": parcel.area or "", "amount": parcel.amount, "state": parcel.state}
                                  for parcel in run.parcel_ids]} for run in runs.sorted(lambda run: (run.state != "out", run.driver_id.name))],
            "road": sum(run.cash_due for run in runs if run.state == "out"), "safe": sum(run.cash_in for run in runs if run.state == "settled"),
            "open": sum(runs.mapped("open_count")), "back": len(runs.parcel_ids.filtered(lambda parcel: parcel.state == "returned")),
            "owed": [{"id": driver.id, "name": driver.name, "balance": driver.balance} for driver in self.env["delivery.driver"].search([]) if driver.balance],
            "why": [{"text": text or _("No reason"), "count": count} for text, count in sorted(why.items(), key=lambda item: -item[1])[:5]],
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("delivery.run"):
            runs = self.env["delivery.run"].search([("state", "=", "out")])
            tiles.append({"menu": "driver_cash.menu_root", "value": f"{sum(runs.mapped('cash_due')):,.0f}", "label": _("cash with the drivers now"), "alert": False})
        return tiles
