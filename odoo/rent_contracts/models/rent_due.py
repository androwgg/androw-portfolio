import logging

from odoo import _, api, fields, models
from odoo.exceptions import UserError

_logger = logging.getLogger(__name__)
DAYS_AHEAD = 5


class RentDue(models.Model):
    _name = "rent.due"
    _description = "Rent Due"
    _order = "date, id"

    contract_id = fields.Many2one("rent.contract", required=True, ondelete="cascade", index=True)
    tenant_id = fields.Many2one(related="contract_id.tenant_id", store=True)
    unit_id = fields.Many2one(related="contract_id.unit_id", store=True)
    company_id = fields.Many2one(related="contract_id.company_id", store=True)
    currency_id = fields.Many2one(related="contract_id.currency_id")
    date = fields.Date(required=True, index=True)
    amount = fields.Monetary(required=True)
    invoice_id = fields.Many2one("account.move", readonly=True, copy=False)
    residual = fields.Monetary(compute="_compute_status", string="Still Due")
    status = fields.Selection([("coming", "Coming"), ("open", "Invoiced"), ("late", "Late"), ("paid", "Paid")],
                              compute="_compute_status")

    _sql_constraints = [("date_uniq", "unique(contract_id, date)", "This month is already in the contract.")]

    @api.depends("contract_id.name", "date")
    def _compute_display_name(self):
        for due in self:
            due.display_name = f"{due.contract_id.name} {due.date}"

    # the invoice is the truth: a payment registered in Accounting shows up here by itself
    @api.depends("invoice_id.payment_state", "invoice_id.amount_residual", "invoice_id.state", "date")
    def _compute_status(self):
        today = fields.Date.context_today(self)
        for due in self:
            invoice = due.invoice_id if due.invoice_id.state != "cancel" else due.invoice_id.browse()
            due.residual = invoice.amount_residual if invoice else due.amount
            if invoice and invoice.payment_state in ("paid", "in_payment", "reversed"):
                due.status = "paid"
            elif due.date < today:
                due.status = "late"
            else:
                due.status = "open" if invoice else "coming"

    def _make_invoice(self):
        self.ensure_one()
        if self.invoice_id and self.invoice_id.state != "cancel":
            raise UserError(_("%s already has an invoice.", self.display_name))
        product = self.env.ref("rent_contracts.product_rent")
        self.invoice_id = self.env["account.move"].with_company(self.company_id).create({
            "move_type": "out_invoice",
            "partner_id": self.tenant_id.id,
            "invoice_date": self.date,
            "invoice_date_due": self.date,
            "ref": self.contract_id.name,
            "invoice_line_ids": [(0, 0, {
                "product_id": product.id,
                "name": _("Rent of %(unit)s, month of %(date)s", unit=self.unit_id.display_name, date=self.date.strftime("%m/%Y")),
                "price_unit": self.amount,
                "tax_ids": [(6, 0, [])],
            })],
        })
        self.invoice_id.action_post()

    def action_invoice(self):
        for due in self:
            due._make_invoice()

    @api.model
    def _cron_invoice(self):
        """Invoice what falls due in the next days. One broken contract must not stop the others."""
        limit = fields.Date.add(fields.Date.context_today(self), days=DAYS_AHEAD)
        for due in self.search([("invoice_id", "=", False), ("date", "<=", limit), ("contract_id.state", "=", "running")]):
            try:
                with self.env.cr.savepoint():
                    due._make_invoice()
            except UserError as error:
                _logger.warning("Rent due %s was not invoiced: %s", due.id, error)
                due.contract_id.message_post(body=_("The invoice of %(date)s was not made: %(error)s", date=due.date, error=error))
