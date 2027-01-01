from datetime import timedelta

from odoo import _, api, fields, models


class BranchClosing(models.Model):
    _inherit = "branch.closing"

    @api.model
    def desk_data(self, day=False):
        """What the overview draws. Nothing here is sudo: a cashier sees only the branches they work in."""
        today = fields.Date.context_today(self)
        day = min(fields.Date.to_date(day) or today, today)
        branches = self.env["shop.branch"].search([])
        week = [day - timedelta(days=back) for back in range(6, -1, -1)]
        closings = self.search([("branch_id", "in", branches.ids), ("date", ">=", week[0]), ("date", "<=", day)])
        by_key = {(closing.branch_id.id, closing.date): closing for closing in closings}
        state = dict(self._fields["state"]._description_selection(self.env))

        def brief(closing):
            return closing and {"id": closing.id, "expected": closing.expected_cash, "counted": closing.counted_cash,
                                "diff": closing.difference, "flag": closing.needs_reason, "state": closing.state,
                                "state_name": state[closing.state], "reason": closing.reason or "", "cashier": closing.cashier_id.name,
                                "notes": [[line.banknote, line.quantity] for line in closing.count_ids]}
        return {
            "day": fields.Date.to_string(day),
            "last": day == today,
            "currency": self.env.company.currency_id.symbol,
            "days": [fields.Date.to_string(each) for each in week],
            "branches": [{"id": branch.id, "name": branch.name, "tolerance": branch.tolerance,
                          "now": brief(by_key.get((branch.id, day))),
                          "week": [brief(by_key.get((branch.id, each))) for each in week]} for branch in branches],
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("branch.closing"):
            waiting = self.env["branch.closing"].search_count([("state", "=", "submitted")])
            tiles.append({"menu": "branch_closing.menu_root", "value": waiting, "label": _("closings waiting for approval"), "alert": False})
        return tiles
