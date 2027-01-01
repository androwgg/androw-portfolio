from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models


class SaleInstallment(models.Model):
    _inherit = "sale.installment"

    @api.model
    def desk_data(self):
        today = fields.Date.context_today(self)
        first = today.replace(day=1) - relativedelta(months=5)
        months = [first + relativedelta(months=step) for step in range(12)]
        lines = self.search([("order_id.state", "=", "sale")])
        rows = [{"id": line.id, "order": line.order_id.name, "customer": line.partner_id.name, "phone": line.phone or "",
                 "date": fields.Date.to_string(line.due_date), "month": fields.Date.to_string(line.due_date.replace(day=1)),
                 "amount": line.amount, "paid": line.paid, "left": line.residual, "status": line.status, "late": line.days_late,
                 "number": line.sequence} for line in lines]
        late = [row for row in rows if row["status"] == "late"]
        return {
            "currency": self.env.company.currency_id.symbol,
            "now": fields.Date.to_string(today.replace(day=1)),
            "months": [{"key": key, "paid": sum(row["paid"] for row in rows if row["month"] == key),
                        "late": sum(row["left"] for row in late if row["month"] == key),
                        "left": sum(row["left"] for row in rows if row["month"] == key and row["status"] != "late")}
                       for key in map(fields.Date.to_string, months)],
            "rows": rows,
            "paid": sum(row["paid"] for row in rows),
            "late": sum(row["left"] for row in late),
            "left": sum(row["left"] for row in rows if row["status"] != "late"),
            "late_people": len({row["customer"] for row in late}),
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("sale.installment"):
            late = self.env["sale.installment"].search_count([("days_late", ">", 0), ("order_id.state", "=", "sale")])
            tiles.append({"menu": "sale_installments.menu_root", "value": late, "label": _("late installments"), "alert": bool(late)})
        return tiles
