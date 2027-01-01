from odoo import _, api, fields, models


class BranchRequest(models.Model):
    _inherit = "branch.request"

    @api.model
    def desk_data(self):
        branches = self.env["stock.warehouse"].search([("supply_warehouse_id", "!=", False)])
        hub = branches.supply_warehouse_id[:1]
        branches = branches.filtered(lambda branch: branch.supply_warehouse_id == hub)[:6]
        requests = self.search([("branch_id", "in", branches.ids), ("state", "in", ("draft", "sent", "approved", "done"))], limit=40)
        state = dict(self._fields["state"]._description_selection(self.env))
        asked = {}
        for line in requests.filtered(lambda request: request.state == "sent").line_ids:
            asked[line.product_id] = asked.get(line.product_id, 0) + line.requested
        products = requests.line_ids.product_id.with_context(warehouse_id=hub.id)
        return {
            "hub": hub.name or "",
            "may_approve": self.env.user.has_group("stock.group_stock_manager"),
            "branches": [{"id": branch.id, "name": branch.name} for branch in branches],
            "requests": [{"id": request.id, "name": request.name, "branch": request.branch_id.id, "branch_name": request.branch_id.name,
                          "state": request.state, "state_name": state[request.state], "urgent": request.priority == "1",
                          "needed": fields.Date.to_string(request.needed_on), "short": request.short_count,
                          "lines": [{"name": line.product_id.display_name, "asked": line.requested, "there": line.available}
                                    for line in request.line_ids]} for request in requests],
            "stock": sorted(({"name": product.display_name, "there": product.free_qty, "asked": asked.get(product, 0)} for product in products),
                            key=lambda row: row["there"] - row["asked"]),
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("branch.request"):
            count = self.env["branch.request"].search_count([("state", "=", "sent")])
            tiles.append({"menu": "branch_request.menu_root", "value": count, "label": _("requests waiting for the warehouse"), "alert": False})
        return tiles
