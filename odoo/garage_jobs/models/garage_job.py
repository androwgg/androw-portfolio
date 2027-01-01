import re
import secrets

from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError

MARK_KINDS = ("scratch", "dent", "broken")
STEP_FIELDS = {"state", "answered_on", "answered_by", "token"}


class GarageJob(models.Model):
    _name = "garage.job"
    _description = "Garage Job"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "promised, id desc"

    name = fields.Char(default="/", readonly=True, copy=False)
    car_id = fields.Many2one("garage.car", required=True, tracking=True)
    owner_id = fields.Many2one(related="car_id.owner_id", store=True)
    phone = fields.Char(related="car_id.phone")
    company_id = fields.Many2one("res.company", required=True, default=lambda self: self.env.company)
    currency_id = fields.Many2one(related="company_id.currency_id")
    kilometers = fields.Integer()
    complaint = fields.Text(string="What the Owner Says")
    marks = fields.Json(string="Marks on the Car", copy=False, help="Scratches and dents that were there when the car came in.")
    bay_id = fields.Many2one("garage.bay", string="Lift", tracking=True)
    promised = fields.Datetime(string="Promised For")
    line_ids = fields.One2many("garage.job.line", "job_id", string="Work and Parts", copy=False)
    asked_total = fields.Monetary(compute="_compute_totals", string="Quote")
    total = fields.Monetary(compute="_compute_totals", string="To Pay", help="Only what the owner said yes to.")
    unanswered = fields.Integer(compute="_compute_totals")
    state = fields.Selection(
        [("in", "Checked in"), ("waiting", "Waiting for the owner"), ("working", "Being fixed"), ("ready", "Ready"), ("out", "Delivered")],
        default="in", required=True, tracking=True, copy=False, group_expand=True,
    )
    token = fields.Char(copy=False, readonly=True, groups="garage_jobs.group_user")
    answered_on = fields.Datetime(readonly=True, copy=False)
    answered_by = fields.Char(readonly=True, copy=False)

    _sql_constraints = [("kilometers_positive", "CHECK(kilometers >= 0)", "The reading cannot be negative.")]

    @api.depends("line_ids.subtotal", "line_ids.answer")
    def _compute_totals(self):
        for job in self:
            job.asked_total = sum(job.line_ids.mapped("subtotal"))
            job.total = sum(job.line_ids.filtered(lambda line: line.answer == "yes").mapped("subtotal"))
            job.unanswered = len(job.line_ids.filtered(lambda line: not line.answer))

    @api.constrains("bay_id", "state")
    def _check_bay(self):
        for job in self.filtered(lambda job: job.bay_id and job.state in ("in", "waiting", "working")):
            other = self.search([("id", "!=", job.id), ("bay_id", "=", job.bay_id.id), ("state", "in", ("in", "waiting", "working"))], limit=1)
            if other:
                raise ValidationError(_("%(car)s is still on %(lift)s.", car=other.car_id.display_name, lift=job.bay_id.name))

    @api.constrains("kilometers", "car_id")
    def _check_kilometers(self):
        for job in self.filtered("kilometers"):
            before = job.car_id.job_ids.filtered(lambda other: other.id < job.id and other.kilometers > job.kilometers)
            if before:
                raise ValidationError(_("This car was already at %s km on an earlier visit.", before[0].kilometers))

    @api.constrains("marks")
    def _check_marks(self):
        for job in self:
            marks = job.marks or []
            good = isinstance(marks, list) and len(marks) <= 60 and all(
                isinstance(mark, dict) and mark.get("kind") in MARK_KINDS
                and all(isinstance(mark.get(axis), (int, float)) and 0 <= mark[axis] <= 100 for axis in ("x", "y")) for mark in marks)
            if not good:
                raise ValidationError(_("The marks on the car are not valid."))

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if STEP_FIELDS & set(vals) and not self.env.su:
                raise UserError(_("Use the buttons to move a job forward."))
            if vals.get("name", "/") == "/":
                vals["name"] = self.env["ir.sequence"].next_by_code("garage.job") or "/"
        return super().create(vals_list)

    def write(self, vals):
        if STEP_FIELDS & set(vals) and not self.env.su:
            raise UserError(_("Use the buttons to move a job forward."))
        # the drawing protects both sides, so it is closed once the owner has seen the quote
        if "marks" in vals and any(job.state != "in" for job in self):
            raise UserError(_("The marks were recorded when the car came in and cannot change now."))
        return super().write(vals)

    def _expect(self, *states):
        names = dict(self._fields["state"]._description_selection(self.env))
        for job in self:
            if job.state not in states:
                raise UserError(_("%(name)s is already “%(state)s”.", name=job.name, state=names[job.state]))

    def action_ask(self):
        """Give the quote a link of its own; the owner answers it without logging in."""
        self._expect("in", "working")
        for job in self:
            if not job.unanswered:
                raise UserError(_("Add the work and parts first."))
            job.sudo().write({"state": "waiting", "token": secrets.token_urlsafe(18)})

    def _answer(self, accepted, name):
        """The owner's answer. Lines that were answered before keep their answer."""
        self.ensure_one()
        self._expect("waiting")
        open_lines = self.line_ids.filtered(lambda line: not line.answer)
        for line in open_lines:
            line.sudo().answer = "yes" if line.id in accepted else "no"
        self.sudo().write({"state": "working", "answered_on": fields.Datetime.now(), "answered_by": name, "token": False})
        said = open_lines.filtered(lambda line: line.answer == "yes")
        self.message_post(body=_("%(name)s answered the quote: %(yes)s of %(all)s lines approved.", name=name, yes=len(said), all=len(open_lines)))

    def action_ready(self):
        self._expect("working")
        if any(job.unanswered for job in self):
            raise UserError(_("The owner did not answer every line yet. Ask again, or remove what is not needed."))
        self.sudo().write({"state": "ready"})

    def action_deliver(self):
        self._expect("ready")
        self.sudo().write({"state": "out", "bay_id": False})

    def action_open_quote(self):
        self.ensure_one()
        if not self.token:
            raise UserError(_("There is no open quote on this job."))
        return {"type": "ir.actions.act_url", "url": f"/garage/quote/{self.token}", "target": "new"}


class GarageJobLine(models.Model):
    _name = "garage.job.line"
    _description = "Work or Part"
    _order = "urgent desc, id"

    job_id = fields.Many2one("garage.job", required=True, ondelete="cascade", index=True)
    currency_id = fields.Many2one(related="job_id.currency_id")
    kind = fields.Selection([("labour", "Work"), ("part", "Part")], default="labour", required=True)
    name = fields.Char(string="Description", required=True)
    urgent = fields.Boolean(string="Cannot Wait")
    quantity = fields.Float(default=1, required=True)
    price = fields.Monetary(required=True)
    subtotal = fields.Monetary(compute="_compute_subtotal", store=True)
    answer = fields.Selection([("yes", "Yes"), ("no", "No")], readonly=True, copy=False)

    _sql_constraints = [("positive", "CHECK(quantity > 0 AND price >= 0)", "Check the quantity and the price.")]

    @api.depends("quantity", "price")
    def _compute_subtotal(self):
        for line in self:
            line.subtotal = line.quantity * line.price

    @api.model_create_multi
    def create(self, vals_list):
        if not self.env.su and any(vals.get("answer") for vals in vals_list):
            raise UserError(_("Only the owner answers the quote."))
        lines = super().create(vals_list)
        lines._check_job_open()
        return lines

    def write(self, vals):
        if not self.env.su:
            if "answer" in vals:
                raise UserError(_("Only the owner answers the quote."))
            self._check_job_open()
            if any(line.answer for line in self):
                raise UserError(_("The owner already answered this line. Add a new one instead."))
        return super().write(vals)

    @api.ondelete(at_uninstall=False)
    def _unlink_open(self):
        self._check_job_open()
        if any(line.answer == "yes" for line in self):
            raise UserError(_("The owner already said yes to this line."))

    def _check_job_open(self):
        if not self.env.su and any(line.job_id.state not in ("in", "working") for line in self):
            raise UserError(_("The quote is with the owner or the job is finished, so its lines are closed."))


def clean_name(text):
    return re.sub(r"\s+", " ", text or "").strip()[:60]
