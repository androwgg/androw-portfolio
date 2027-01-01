from datetime import date

from dateutil.relativedelta import relativedelta

from odoo import fields
from odoo.addons.account.tests.common import AccountTestInvoicingCommon
from odoo.exceptions import UserError, ValidationError
from odoo.tests import new_test_user, tagged


@tagged("post_install", "-at_install")
class TestRent(AccountTestInvoicingCommon):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.unit = cls.env["rent.unit"].create({"building": "Test Tower", "name": "Shop 1", "kind": "shop"})

    def _contract(self, start="2026-01-15", **vals):
        return self.env["rent.contract"].create({
            "unit_id": self.unit.id, "tenant_id": self.partner_a.id, "date_start": start, "years": 3, "rent": 10000,
            "increase": 10, **vals})

    def test_dues_and_compound_increase(self):
        contract = self._contract()
        self.assertEqual(contract.date_end, date(2029, 1, 14))
        contract.action_start()
        amounts = contract.due_ids.mapped("amount")
        self.assertEqual(len(amounts), 36)
        self.assertEqual([amounts[0], amounts[11], amounts[12], amounts[23], amounts[24], amounts[35]],
                         [10000, 10000, 11000, 11000, 12100, 12100])
        self.assertAlmostEqual(sum(amounts), 12 * (10000 + 11000 + 12100), 2)
        self.assertEqual(contract.due_ids[-1].date, date(2028, 12, 15))

    def test_month_end_and_leap_year(self):
        contract = self._contract(start="2027-08-31", years=1)
        contract.action_start()
        days = contract.due_ids.mapped("date")
        self.assertEqual((days[1], days[6], days[7]), (date(2027, 9, 30), date(2028, 2, 29), date(2028, 3, 31)))
        self.assertEqual(len(set(contract.due_ids.mapped("amount"))), 1)

    def test_overlap(self):
        first = self._contract()
        first.action_start()
        with self.assertRaises(ValidationError):
            self._contract(start="2029-01-14", tenant_id=self.partner_b.id).action_start()
        second = self._contract(start="2029-01-15", tenant_id=self.partner_b.id)
        second.action_start()
        self.assertEqual(second.state, "running")

    def test_terms_are_locked(self):
        contract = self._contract()
        biller = new_test_user(self.env, "rent_biller", groups="account.group_account_invoice")
        contract = contract.with_user(biller)
        with self.assertRaises(UserError):
            contract.state = "running"
        contract.action_start()
        with self.assertRaises(UserError):
            contract.rent = 1
        with self.assertRaises(UserError):
            contract.state = "draft"
        with self.assertRaises(UserError):
            contract.action_start()
        with self.assertRaises(UserError):
            contract.unlink()

    def test_cron_invoices_once_and_payment_shows(self):
        today = fields.Date.context_today(self.unit)
        contract = self._contract(start=today - relativedelta(months=2), years=1)
        contract.action_start()
        self.env["rent.due"]._cron_invoice()
        self.env["rent.due"]._cron_invoice()
        invoiced = contract.due_ids.filtered("invoice_id")
        self.assertEqual(len(invoiced), 3)
        self.assertEqual(set(invoiced.invoice_id.mapped("state")), {"posted"})
        self.assertEqual(invoiced.invoice_id.mapped("amount_total"), [10000.0] * 3)
        self.assertEqual(invoiced.mapped("status"), ["late", "late", "open"])
        self.assertEqual(contract.unpaid, 20000)
        self.env["account.payment.register"].with_context(
            active_model="account.move", active_ids=invoiced[0].invoice_id.ids).create({}).action_create_payments()
        self.assertEqual(invoiced[0].status, "paid")
        self.assertEqual(contract.unpaid, 10000)

    def test_end_removes_the_future_only(self):
        today = fields.Date.context_today(self.unit)
        contract = self._contract(start=today - relativedelta(months=2), years=1)
        contract.action_start()
        self.env["rent.due"]._cron_invoice()
        contract.action_end()
        self.assertEqual(len(contract.due_ids), 3)
        self.assertEqual(self.unit.status, "free")
