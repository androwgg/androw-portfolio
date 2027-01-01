from odoo import _, api, fields, models
from odoo.exceptions import UserError, ValidationError


class BranchRequest(models.Model):
    _name = "branch.request"
    _description = "Branch Stock Request"
    _inherit = ["mail.thread", "mail.activity.mixin"]
    _order = "needed_on, id desc"

    name = fields.Char(default="/", readonly=True, copy=False)
    branch_id = fields.Many2one("stock.warehouse", required=True, string="Branch", tracking=True,
                                domain="[('supply_warehouse_id', '!=', False)]")
    source_id = fields.Many2one(related="branch_id.supply_warehouse_id", string="From", store=True)
    company_id = fields.Many2one(related="branch_id.company_id", store=True)
    requested_by_id = fields.Many2one("res.users", default=lambda self: self.env.user, readonly=True)
    needed_on = fields.Date(required=True, default=fields.Date.context_today)
    priority = fields.Selection([("0", "Normal"), ("1", "Urgent")], default="0")
    note = fields.Text()
    line_ids = fields.One2many("branch.request.line", "request_id", string="Products", copy=True)
    picking_id = fields.Many2one("stock.picking", string="Transfer", readonly=True, copy=False)
    state = fields.Selection(
        [("draft", "New"), ("sent", "Requested"), ("approved", "On the way"), ("done", "Received"), ("refused", "Refused")],
        compute="_compute_state", store=True, readonly=False, default="draft", tracking=True, copy=False,
        group_expand=True,
    )
    short_count = fields.Integer(compute="_compute_short_count", string="Short Products")

    # the transfer is the truth: when it is done or cancelled, the request follows
    @api.depends("picking_id.state")
    def _compute_state(self):
        for request in self:
            if request.picking_id.state == "done":
                request.state = "done"
            elif request.picking_id.state == "cancel":
                request.state = "sent"
            else:
                request.state = request.state or "draft"

    @api.depends("line_ids.available", "line_ids.requested")
    def _compute_short_count(self):
        for request in self:
            request.short_count = len(request.line_ids.filtered("is_short"))

    @api.model_create_multi
    def create(self, vals_list):
        self._check_steps(*vals_list)
        for vals in vals_list:
            if vals.get("name", "/") == "/":
                vals["name"] = self.env["ir.sequence"].next_by_code("branch.request") or "/"
        return super().create(vals_list)

    def write(self, vals):
        self._check_steps(vals)
        return super().write(vals)

    def _check_steps(self, *vals_list):
        """The state is never written directly, not even through the API: the buttons below check who may do what."""
        if not self.env.su and any({"state", "picking_id"} & set(vals) for vals in vals_list):
            raise UserError(_("Use the buttons to move a request forward."))

    @api.ondelete(at_uninstall=False)
    def _unlink_only_new(self):
        if any(request.state not in ("draft", "refused") for request in self):
            raise UserError(_("A request that was sent cannot be deleted. Refuse it instead."))

    def _expect(self, *states):
        for request in self:
            if request.state not in states:
                raise UserError(_("%(name)s is already “%(state)s”.", name=request.name,
                                  state=dict(request._fields["state"]._description_selection(self.env))[request.state]))

    def action_send(self):
        self._expect("draft")
        for request in self:
            if not request.source_id:
                raise UserError(_("Set which warehouse supplies %s first.", request.branch_id.name))
            if not request.line_ids:
                raise UserError(_("Add the products you need."))
            for line in request.line_ids:
                line.approved = line.requested
        self.sudo().write({"state": "sent"})

    def action_fill_available(self):
        """Approve what the warehouse really has, never more than what was asked."""
        self._expect("sent")
        for line in self.line_ids:
            line.approved = max(0, min(line.requested, line.available))

    def action_approve(self):
        if not self.env.user.has_group("stock.group_stock_manager"):
            raise UserError(_("Only the warehouse manager can approve a request."))
        self._expect("sent")
        for request in self:
            lines = request.line_ids.filtered(lambda line: line.approved > 0)
            if not lines:
                raise UserError(_("Nothing was approved. Refuse the request instead."))
            short = lines.filtered(lambda line: line.approved > line.available)
            if short:
                raise UserError(_("There is not enough stock for: %s. Press “Approve what is there”.",
                                  ", ".join(short.product_id.mapped("display_name"))))
            source, target = request.source_id, request.branch_id
            picking = self.env["stock.picking"].create({
                "picking_type_id": source.int_type_id.id,
                "location_id": source.lot_stock_id.id,
                "location_dest_id": target.lot_stock_id.id,
                "origin": request.name,
                "scheduled_date": request.needed_on,
                "move_ids": [(0, 0, {
                    "name": line.product_id.display_name,
                    "product_id": line.product_id.id,
                    "product_uom": line.product_id.uom_id.id,
                    "product_uom_qty": line.approved,
                    "location_id": source.lot_stock_id.id,
                    "location_dest_id": target.lot_stock_id.id,
                }) for line in lines],
            })
            picking.action_confirm()
            picking.action_assign()
            request.sudo().write({"picking_id": picking.id, "state": "approved"})

    def action_refuse(self):
        if not self.env.user.has_group("stock.group_stock_manager"):
            raise UserError(_("Only the warehouse manager can refuse a request."))
        self._expect("sent")
        self.sudo().write({"state": "refused"})

    def action_view_picking(self):
        self.ensure_one()
        return {"type": "ir.actions.act_window", "res_model": "stock.picking", "res_id": self.picking_id.id,
                "view_mode": "form"}


class BranchRequestLine(models.Model):
    _name = "branch.request.line"
    _description = "Branch Stock Request Line"

    request_id = fields.Many2one("branch.request", required=True, ondelete="cascade", index=True)
    product_id = fields.Many2one("product.product", required=True, domain="[('is_storable', '=', True)]")
    uom_id = fields.Many2one(related="product_id.uom_id")
    requested = fields.Float(required=True, default=1, digits="Product Unit of Measure")
    approved = fields.Float(digits="Product Unit of Measure")
    available = fields.Float(compute="_compute_available", string="In Warehouse", digits="Product Unit of Measure")
    in_branch = fields.Float(compute="_compute_available", string="In Branch", digits="Product Unit of Measure")
    is_short = fields.Boolean(compute="_compute_available")

    _sql_constraints = [
        ("requested_positive", "CHECK(requested > 0)", "Ask for more than zero."),
        ("approved_positive", "CHECK(approved IS NULL OR approved >= 0)", "The approved quantity cannot be negative."),
        ("product_uniq", "unique(request_id, product_id)", "This product is already in the request."),
    ]

    @api.depends("product_id", "requested", "request_id.source_id", "request_id.branch_id")
    def _compute_available(self):
        for line in self:
            source, branch, product = line.request_id.source_id, line.request_id.branch_id, line.product_id
            # free_qty leaves out what is already reserved for other branches
            line.available = product.with_context(warehouse_id=source.id).sudo().free_qty if source and product else 0
            line.in_branch = product.with_context(warehouse_id=branch.id).sudo().qty_available if branch and product else 0
            line.is_short = line.requested > line.available

    def _check_line_open(self, vals):
        """After sending, only the warehouse manager changes a line, and only the approved quantity."""
        manager = self.env.user.has_group("stock.group_stock_manager")
        for line in self:
            state = line.request_id.state
            if state != "draft" and not (state == "sent" and manager and set(vals) <= {"approved"}):
                raise UserError(_("This request was sent. Its products can no longer change."))

    @api.model_create_multi
    def create(self, vals_list):
        lines = super().create(vals_list)
        lines._check_line_open({"product_id": True})
        return lines

    def write(self, vals):
        self._check_line_open(vals)
        return super().write(vals)

    @api.ondelete(at_uninstall=False)
    def _unlink_only_open(self):
        self._check_line_open({"product_id": True})

    @api.constrains("approved", "requested")
    def _check_approved(self):
        for line in self:
            if line.approved > line.requested:
                raise ValidationError(_("You approved more %s than the branch asked for.", line.product_id.display_name))
