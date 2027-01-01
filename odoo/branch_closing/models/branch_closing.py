from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError

BANKNOTES = (200, 100, 50, 20, 10, 5, 1, 0.5)
# chatter and activities stay open after the numbers are locked
FREE_FIELDS = {"message_follower_ids", "message_ids", "activity_ids", "message_main_attachment_id"}
# a user never writes these directly, not even through the API: the buttons check the rules and then write as superuser
STEP_FIELDS = {"state", "approved_by_id"}


class BranchClosing(models.Model):
    _name = "branch.closing"
    _description = "Branch Daily Closing"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "date desc, id desc"

    name = fields.Char(default="/", readonly=True, copy=False)
    branch_id = fields.Many2one("shop.branch", required=True, tracking=True)
    company_id = fields.Many2one(related="branch_id.company_id", store=True)
    currency_id = fields.Many2one(related="company_id.currency_id")
    date = fields.Date(required=True, default=fields.Date.context_today, tracking=True)
    cashier_id = fields.Many2one("res.users", required=True, default=lambda self: self.env.user)
    state = fields.Selection(
        [("draft", "Counting"), ("submitted", "Waiting for approval"), ("approved", "Approved")],
        default="draft", required=True, tracking=True, copy=False,
    )
    opening_float = fields.Monetary(compute="_compute_opening_float", store=True, readonly=False, precompute=True)
    cash_sales = fields.Monetary(help="Cash sales of the day, from the till report.")
    expense_ids = fields.One2many("branch.closing.expense", "closing_id", string="Cash Paid Out")
    count_ids = fields.One2many("branch.closing.count", "closing_id", string="Banknotes",
                                default=lambda self: self._default_counts())
    paid_out = fields.Monetary(compute="_compute_totals", store=True)
    expected_cash = fields.Monetary(compute="_compute_totals", store=True)
    counted_cash = fields.Monetary(compute="_compute_totals", store=True)
    difference = fields.Monetary(compute="_compute_totals", store=True, tracking=True)
    needs_reason = fields.Boolean(compute="_compute_needs_reason")
    reason = fields.Text(string="Why is there a difference?")
    approved_by_id = fields.Many2one("res.users", readonly=True, copy=False)

    _sql_constraints = [
        ("branch_date_uniq", "unique(branch_id, date)", "This branch already has a closing on this date."),
    ]

    @api.model
    def _default_counts(self):
        return [(0, 0, {"banknote": note}) for note in BANKNOTES]

    @api.depends("branch_id")
    def _compute_opening_float(self):
        for closing in self:
            closing.opening_float = closing.branch_id.default_float

    @api.depends("opening_float", "cash_sales", "expense_ids.amount", "count_ids.subtotal")
    def _compute_totals(self):
        for closing in self:
            closing.paid_out = sum(closing.expense_ids.mapped("amount"))
            closing.expected_cash = closing.opening_float + closing.cash_sales - closing.paid_out
            closing.counted_cash = sum(closing.count_ids.mapped("subtotal"))
            closing.difference = closing.counted_cash - closing.expected_cash

    @api.depends("difference", "branch_id.tolerance")
    def _compute_needs_reason(self):
        for closing in self:
            currency = closing.currency_id or self.env.company.currency_id
            closing.needs_reason = currency.compare_amounts(abs(closing.difference), closing.branch_id.tolerance) > 0

    @api.constrains("date")
    def _check_date(self):
        for closing in self:
            if closing.date > fields.Date.context_today(closing):
                raise ValidationError(_("You cannot close a day that has not come yet."))

    @api.model_create_multi
    def create(self, vals_list):
        for vals in vals_list:
            if STEP_FIELDS & set(vals) and not self.env.su:
                raise UserError(_("Use the buttons to move a closing forward."))
            if vals.get("name", "/") == "/":
                vals["name"] = self.env["ir.sequence"].next_by_code("branch.closing") or "/"
        return super().create(vals_list)

    def write(self, vals):
        if STEP_FIELDS & set(vals):
            if not self.env.su:
                raise UserError(_("Use the buttons to move a closing forward."))
        elif set(vals) - FREE_FIELDS:
            self._check_open()
        return super().write(vals)

    def _check_open(self):
        if any(closing.state != "draft" for closing in self):
            raise UserError(_("This closing was submitted. Ask the branch manager to send it back before you change it."))

    @api.ondelete(at_uninstall=False)
    def _unlink_only_draft(self):
        if any(closing.state != "draft" for closing in self):
            raise UserError(_("Only a closing that is still being counted can be deleted."))

    def _step(self, vals):
        return self.sudo().write(vals)

    def action_submit(self):
        for closing in self:
            if closing.state != "draft":
                raise UserError(_("This closing was already submitted."))
            if closing.needs_reason and not (closing.reason or "").strip():
                raise UserError(_("The drawer is off by %s. Write the reason before you submit.",
                                  closing.currency_id.format(closing.difference)))
        self._step({"state": "submitted"})

    def action_approve(self):
        if not self.env.user.has_group("branch_closing.group_manager"):
            raise UserError(_("Only a branch manager can approve a closing."))
        for closing in self:
            if closing.state != "submitted":
                raise UserError(_("Only a submitted closing can be approved."))
            if self.env.user in closing.cashier_id | closing.create_uid:
                raise UserError(_("You cannot approve a drawer that you counted yourself."))
        self._step({"state": "approved", "approved_by_id": self.env.user.id})

    def action_recount(self):
        if not self.env.user.has_group("branch_closing.group_manager"):
            raise UserError(_("Only a branch manager can send a closing back."))
        if any(closing.state != "submitted" for closing in self):
            raise UserError(_("Only a submitted closing can be sent back."))
        self._step({"state": "draft"})


class BranchClosingLine(models.AbstractModel):
    """Lines follow their closing: once it is submitted they are locked too."""

    _name = "branch.closing.line.mixin"
    _description = "Line Locked With Its Closing"

    closing_id = fields.Many2one("branch.closing", required=True, ondelete="cascade", index=True)
    currency_id = fields.Many2one(related="closing_id.currency_id")

    @api.model_create_multi
    def create(self, vals_list):
        lines = super().create(vals_list)
        lines.closing_id._check_open()
        return lines

    def write(self, vals):
        self.closing_id._check_open()
        res = super().write(vals)
        self.closing_id._check_open()
        return res

    @api.ondelete(at_uninstall=False)
    def _unlink_only_open(self):
        self.closing_id._check_open()


class BranchClosingCount(models.Model):
    _name = "branch.closing.count"
    _inherit = ["branch.closing.line.mixin"]
    _description = "Banknote Count"
    _order = "banknote desc"

    banknote = fields.Float(required=True, digits=(6, 2))
    quantity = fields.Integer()
    subtotal = fields.Monetary(compute="_compute_subtotal", store=True)

    _sql_constraints = [
        ("positive", "CHECK(quantity >= 0 AND banknote > 0)", "A count cannot be negative."),
        ("note_uniq", "unique(closing_id, banknote)", "This banknote is already in the list."),
    ]

    @api.depends("banknote", "quantity")
    def _compute_subtotal(self):
        for line in self:
            line.subtotal = line.banknote * line.quantity


class BranchClosingExpense(models.Model):
    _name = "branch.closing.expense"
    _inherit = ["branch.closing.line.mixin"]
    _description = "Cash Paid Out of the Drawer"

    name = fields.Char(string="What for", required=True)
    amount = fields.Monetary(required=True)

    _sql_constraints = [("positive", "CHECK(amount > 0)", "The amount must be more than zero.")]
