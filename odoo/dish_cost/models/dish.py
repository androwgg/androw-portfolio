import math

from odoo import _, api, fields, models
from odoo.exceptions import ValidationError

UNITS = [("g", "gram"), ("ml", "millilitre"), ("piece", "piece")]


class KitchenIngredient(models.Model):
    _name = "kitchen.ingredient"
    _description = "Ingredient"
    _order = "name"

    name = fields.Char(required=True, translate=True)
    unit = fields.Selection(UNITS, default="g", required=True)
    pack_size = fields.Float(required=True, default=1000, help="How many grams, millilitres or pieces are in what you buy.")
    pack_price = fields.Monetary(required=True)
    waste = fields.Float(string="Waste %", help="What is peeled, trimmed or spoiled before it reaches the plate.")
    unit_cost = fields.Float(compute="_compute_unit_cost", store=True, digits=(16, 6), help="One usable unit, after the waste.")
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    currency_id = fields.Many2one(related="company_id.currency_id")
    price_ids = fields.One2many("kitchen.price", "ingredient_id", string="Old Prices", readonly=True)
    change = fields.Float(compute="_compute_change", string="Last Change %")

    _sql_constraints = [
        ("size_positive", "CHECK(pack_size > 0 AND pack_price >= 0)", "Check the pack size and its price."),
        ("waste_range", "CHECK(waste >= 0 AND waste < 100)", "The waste is between 0 and 99%."),
    ]

    @api.depends("pack_size", "pack_price", "waste")
    def _compute_unit_cost(self):
        for item in self:
            item.unit_cost = item.pack_price / (item.pack_size or 1) / ((1 - item.waste / 100) or 1)

    @api.depends("price_ids.price", "pack_price")
    def _compute_change(self):
        for item in self:
            before = item.price_ids.sorted("id", reverse=True)[1:2].price
            item.change = (item.pack_price / before - 1) * 100 if before else 0

    def _log_price(self):
        self.env["kitchen.price"].sudo().create([{"ingredient_id": item.id, "price": item.pack_price, "size": item.pack_size} for item in self])

    @api.model_create_multi
    def create(self, vals_list):
        items = super().create(vals_list)
        items._log_price()
        return items

    def write(self, vals):
        before = {item: (item.pack_price, item.pack_size) for item in self}
        res = super().write(vals)
        self.filtered(lambda item: (item.pack_price, item.pack_size) != before[item])._log_price()
        return res


class KitchenPrice(models.Model):
    _name = "kitchen.price"
    _description = "Price Paid Before"
    _order = "id desc"

    ingredient_id = fields.Many2one("kitchen.ingredient", required=True, ondelete="cascade", index=True)
    currency_id = fields.Many2one(related="ingredient_id.currency_id")
    date = fields.Date(default=fields.Date.context_today, required=True)
    price = fields.Monetary(required=True)
    size = fields.Float()


class KitchenDish(models.Model):
    _name = "kitchen.dish"
    _description = "Dish"
    _inherit = ["mail.thread"]
    _order = "is_base, name"

    name = fields.Char(required=True, translate=True, tracking=True)
    is_base = fields.Boolean(string="Sauce or Base", help="Made once and used in other dishes.")
    makes = fields.Float(default=1, help="How many grams or millilitres the recipe makes.")
    price = fields.Monetary(string="Menu Price", tracking=True)
    target = fields.Float(string="Target Cost %", default=30)
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    currency_id = fields.Many2one(related="company_id.currency_id")
    line_ids = fields.One2many("kitchen.dish.line", "dish_id", string="Recipe", copy=True)
    cost = fields.Monetary(compute="_compute_cost", store=True, recursive=True)
    share = fields.Float(compute="_compute_margin", string="Cost %")
    margin = fields.Monetary(compute="_compute_margin", string="Left After Cost")
    suggested = fields.Monetary(compute="_compute_margin", string="Suggested Price")
    status = fields.Selection([("good", "Good"), ("tight", "Above target"), ("loss", "Sold at a loss")], compute="_compute_margin")

    _sql_constraints = [
        ("numbers", "CHECK(makes > 0 AND (price IS NULL OR price >= 0))", "Check the numbers of the dish."),
        ("target_range", "CHECK(target > 0 AND target <= 100)", "The target is between 1 and 100%."),
    ]

    @api.depends("line_ids.cost")
    def _compute_cost(self):
        for dish in self:
            dish.cost = sum(dish.line_ids.mapped("cost"))

    @api.depends("cost", "price", "target")
    def _compute_margin(self):
        for dish in self:
            dish.share = dish.cost / dish.price * 100 if dish.price else 0
            dish.margin = dish.price - dish.cost
            # rounded up to the next five pounds: nobody prints 93.37 on a menu
            dish.suggested = math.ceil(round(dish.cost / (dish.target or 30) * 100, 6) / 5) * 5
            dish.status = "loss" if dish.cost > dish.price else "tight" if dish.share > dish.target else "good"

    def _parts(self):
        """The dish broken down to what is really bought: {ingredient: cost}, sauces included."""
        self.ensure_one()
        parts = {}
        for line in self.line_ids:
            if line.ingredient_id:
                parts[line.ingredient_id] = parts.get(line.ingredient_id, 0) + line.cost
            else:
                for item, cost in line.base_id._parts().items():
                    parts[item] = parts.get(item, 0) + cost * line.quantity / line.base_id.makes
        return parts

    def action_use_suggested(self):
        for dish in self:
            dish.price = dish.suggested


class KitchenDishLine(models.Model):
    _name = "kitchen.dish.line"
    _description = "Recipe Line"

    dish_id = fields.Many2one("kitchen.dish", required=True, ondelete="cascade", index=True)
    currency_id = fields.Many2one(related="dish_id.currency_id")
    ingredient_id = fields.Many2one("kitchen.ingredient", ondelete="restrict")
    base_id = fields.Many2one("kitchen.dish", string="or Sauce", domain="[('is_base', '=', True)]", ondelete="restrict")
    quantity = fields.Float(required=True)
    cost = fields.Float(compute="_compute_cost", store=True, digits=(16, 4), recursive=True)

    _sql_constraints = [
        ("quantity_positive", "CHECK(quantity > 0)", "The quantity must be more than zero."),
        ("one_source", "CHECK((ingredient_id IS NULL) <> (base_id IS NULL))", "Choose an ingredient or a sauce, not both."),
    ]

    @api.depends("quantity", "ingredient_id.unit_cost", "base_id.cost", "base_id.makes")
    def _compute_cost(self):
        for line in self:
            each = line.ingredient_id.unit_cost if line.ingredient_id else line.base_id.cost / (line.base_id.makes or 1)
            line.cost = each * line.quantity

    @api.constrains("base_id", "dish_id")
    def _check_loop(self):
        for line in self.filtered("base_id"):
            seen, todo = set(), line.base_id
            while todo:
                if line.dish_id in todo:
                    raise ValidationError(_("%s would be made of itself.", line.dish_id.name))
                seen |= set(todo.ids)
                todo = todo.line_ids.base_id.filtered(lambda dish: dish.id not in seen)
            if not line.base_id.is_base:
                raise ValidationError(_("%s is not marked as a sauce or a base.", line.base_id.name))
