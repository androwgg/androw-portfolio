from odoo import _, api, fields, models


class StampMove(models.Model):
    _inherit = "stamp.move"

    @api.model
    def desk_data(self):
        needed = self.env["pos.config"].search([("stamps_needed", ">", 0)], limit=1).stamps_needed or 10
        groups = self._read_group([], ["partner_id"], ["quantity:sum", "create_date:max"])
        cards = [{"id": partner.id, "name": partner.name, "phone": partner.phone or "", "balance": total, "free": max(total, 0) // needed,
                  "on": total % needed if total > 0 else 0, "last": fields.Date.to_string(fields.Datetime.context_timestamp(self, last).date())}
                 for partner, total, last in groups]
        month = fields.Date.context_today(self).replace(day=1)
        sums = dict(self._read_group([("create_date", ">=", month)], ["kind"], ["quantity:sum"]))
        return {
            "needed": needed,
            "cards": sorted(cards, key=lambda card: (-card["free"], -card["on"])),
            "ready": sum(card["free"] for card in cards),
            "earned": sums.get("earn", 0), "given": -sums.get("spend", 0) // needed,
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("stamp.move"):
            ready = self.env["stamp.move"].desk_data()["ready"]
            tiles.append({"menu": "pos_stamps.menu_root", "value": ready, "label": _("free cups waiting for their owners"), "alert": False})
        return tiles
