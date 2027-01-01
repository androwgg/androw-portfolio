from odoo import _, api, models


class KitchenDish(models.Model):
    _inherit = "kitchen.dish"

    @api.model
    def desk_data(self):
        dishes = self.search([("is_base", "=", False)])
        rows, used = [], {}
        for dish in dishes:
            parts = sorted(dish._parts().items(), key=lambda part: -part[1])
            for item, cost in parts:
                count, total = used.get(item, (0, 0))
                used[item] = (count + 1, total + cost)
            rows.append({"id": dish.id, "name": dish.name, "price": dish.price, "target": dish.target,
                         "parts": [{"item": item.id, "name": item.name, "cost": cost} for item, cost in parts]})
        return {
            "dishes": rows,
            "items": [{"id": item.id, "name": item.name, "price": item.pack_price, "change": round(item.change, 1), "dishes": count}
                      for item, (count, _total) in sorted(used.items(), key=lambda row: -row[1][1])],
        }


class DeskHome(models.AbstractModel):
    _inherit = "desk.home"

    @api.model
    def _tiles(self):
        tiles = super()._tiles()
        if self._may_read("kitchen.dish"):
            dishes = self.env["kitchen.dish"].search([("is_base", "=", False)])
            over = len(dishes.filtered(lambda dish: dish.status != "good"))
            tiles.append({"menu": "dish_cost.menu_root", "value": over, "label": _("dishes cost more than they should"), "alert": bool(over)})
        return tiles
