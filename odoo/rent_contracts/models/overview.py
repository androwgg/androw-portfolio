from dateutil.relativedelta import relativedelta

from odoo import _, api, fields, models


class RentUnit(models.Model):
    _inherit = "rent.unit"

    @api.model
    def desk_data(self):
        today = fields.Date.context_today(self)
        units = self.search([])
        buildings = {}
        for unit in units:
            contract = unit.current_contract_id
            buildings.setdefault(unit.building, []).append({
                "id": unit.id, "name": unit.name, "kind": unit.kind, "area": unit.area, "status": unit.status,
                "contract": contract.id, "tenant": contract.tenant_id.name or "", "phone": contract.tenant_id.phone or "",
                "rent": contract.current_rent if contract else 0, "late": contract.unpaid if contract else 0,
                "ends": fields.Date.to_string(contract.date_end) if contract else "",
            })
        first = today.replace(day=1)
        dues = self.env["rent.due"].search([("unit_id", "in", units.ids), ("date", ">=", first - relativedelta(months=5)),
                                            ("date", "<", first + relativedelta(months=7))])
        months = [first + relativedelta(months=step) for step in range(-5, 7)]
        mine = [unit for group in buildings.values() for unit in group]
        return {
            "currency": self.env.company.currency_id.symbol,
            "buildings": [{"name": name, "units": group} for name, group in buildings.items()],
            "income": sum(unit["rent"] for unit in mine), "late": sum(unit["late"] for unit in mine),
            "empty": len([unit for unit in mine if unit["status"] == "free"]), "count": len(mine),
            "ending": len([unit for unit in mine if unit["status"] == "ending"]),
            "now": fields.Date.to_string(first),
            "months": [{"key": fields.Date.to_string(month),
                        "paid": sum(due.amount - due.residual for due in dues if due.date.replace(day=1) == month),
                        "late": sum(due.residual for due in dues if due.date.replace(day=1) == month and due.status == "late"),
                        "left": sum(due.residual for due in dues if due.date.replace(day=1) == month and due.status != "late")}
                       for month in months],
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("rent.unit"):
            units = self.env["rent.unit"].search([])
            empty = len(units.filtered(lambda unit: unit.status == "free"))
            tiles.append({"menu": "rent_contracts.menu_root", "value": f"{len(units) - empty}/{len(units)}", "label": _("units rented"), "alert": False})
        return tiles
