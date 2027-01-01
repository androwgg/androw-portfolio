from odoo import api, fields, models


class GarageCar(models.Model):
    _name = "garage.car"
    _description = "Car"
    _order = "plate"

    plate = fields.Char(required=True, index=True)
    model = fields.Char(string="Car", required=True, help="Make and model.")
    year = fields.Integer()
    color = fields.Char(help="A CSS colour, used to draw the car.", default="#9fb4bf")
    owner_id = fields.Many2one("res.partner", required=True)
    phone = fields.Char(related="owner_id.phone", readonly=False)
    job_ids = fields.One2many("garage.job", "car_id", string="Visits")
    kilometers = fields.Integer(compute="_compute_kilometers", string="Last Reading (km)")

    _sql_constraints = [("plate_uniq", "unique(plate)", "A car with this plate is already registered.")]

    @api.depends("plate", "model")
    def _compute_display_name(self):
        for car in self:
            car.display_name = f"{car.model} ({car.plate})"

    @api.depends("job_ids.kilometers")
    def _compute_kilometers(self):
        for car in self:
            car.kilometers = max(car.job_ids.mapped("kilometers"), default=0)


class GarageBay(models.Model):
    _name = "garage.bay"
    _description = "Lift"
    _order = "sequence, id"

    name = fields.Char(required=True, translate=True)
    sequence = fields.Integer(default=10)
    active = fields.Boolean(default=True)
