from datetime import timedelta

from odoo import fields
from odoo.exceptions import AccessError, UserError, ValidationError
from odoo.tests import TransactionCase, new_test_user, tagged
from odoo.tools import mute_logger


@tagged("post_install", "-at_install")
class TestClosing(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.cashier = new_test_user(cls.env, "closing_cashier", groups="branch_closing.group_cashier")
        cls.other = new_test_user(cls.env, "closing_other", groups="branch_closing.group_cashier")
        cls.manager = new_test_user(cls.env, "closing_manager", groups="branch_closing.group_manager")
        cls.branch = cls.env["shop.branch"].create({
            "name": "Test branch", "user_ids": [(6, 0, cls.cashier.ids)], "default_float": 500, "tolerance": 10,
        })

    def _closing(self, notes, sales=1000, **vals):
        closing = self.env["branch.closing"].with_user(self.cashier).create({
            "branch_id": self.branch.id, "cash_sales": sales, **vals,
        })
        for line in closing.count_ids:
            line.quantity = notes.get(line.banknote, 0)
        return closing

    def test_totals(self):
        closing = self._closing({200: 7, 50: 1, 0.5: 2}, expense_ids=[(0, 0, {"name": "Water", "amount": 49})])
        self.assertEqual(closing.opening_float, 500)
        self.assertEqual(closing.expected_cash, 1451)
        self.assertEqual(closing.counted_cash, 1451)
        self.assertEqual(closing.difference, 0)
        self.assertFalse(closing.needs_reason)

    def test_difference_needs_a_reason(self):
        closing = self._closing({200: 7, 50: 1, 10: 3})
        self.assertEqual(closing.difference, -20)
        with self.assertRaises(UserError):
            closing.action_submit()
        closing.reason = "A refund was not recorded"
        closing.action_submit()
        self.assertEqual(closing.state, "submitted")

    def test_difference_at_the_tolerance_is_fine(self):
        closing = self._closing({200: 7, 50: 1, 20: 2})
        self.assertEqual(closing.difference, -10)
        closing.action_submit()

    def test_approval_rules(self):
        closing = self._closing({200: 7, 100: 1})
        closing.action_submit()
        with self.assertRaises(UserError):
            closing.action_approve()
        with self.assertRaises(UserError):
            closing.write({"state": "approved"})
        closing.with_user(self.manager).action_approve()
        self.assertEqual(closing.approved_by_id, self.manager)
        with self.assertRaises(UserError):
            closing.with_user(self.manager).write({"cash_sales": 1})
        with self.assertRaises(UserError):
            closing.with_user(self.manager).unlink()

    def test_buttons_cannot_be_skipped(self):
        """Through the API, with a made-up context, on create: the state still needs the buttons."""
        closing = self._closing({})
        for user in (self.cashier, self.manager):
            with self.assertRaises(UserError):
                closing.with_user(user).with_context(closing_step=True).write({"state": "approved"})
            with self.assertRaises(UserError):
                closing.with_user(user).write({"approved_by_id": user.id})
        with self.assertRaises(UserError):
            self._closing({}, state="approved")

    def test_manager_cannot_approve_own_count(self):
        closing = self._closing({200: 7, 100: 1}, cashier_id=self.manager.id)
        closing.action_submit()
        with self.assertRaises(UserError):
            closing.with_user(self.manager).action_approve()

    def test_cashier_sees_only_own_branch(self):
        closing = self._closing({200: 7, 100: 1})
        self.assertFalse(self.env["branch.closing"].with_user(self.other).search([("id", "=", closing.id)]))
        with self.assertRaises(AccessError):
            closing.with_user(self.other).read(["cash_sales"])
        with self.assertRaises(AccessError):
            closing.count_ids.with_user(self.other).read(["quantity"])

    def test_lines_are_locked_after_submit(self):
        closing = self._closing({200: 7, 100: 1})
        closing.action_submit()
        with self.assertRaises(UserError):
            closing.count_ids[0].quantity = 1
        with self.assertRaises(UserError):
            closing.cash_sales = 5

    def test_one_closing_a_day(self):
        self._closing({})
        with mute_logger("odoo.sql_db"), self.assertRaises(Exception):
            self._closing({})

    def test_future_day(self):
        with self.assertRaises(ValidationError):
            self._closing({}, date=fields.Date.today() + timedelta(days=2))

    def test_sheet_prints(self):
        closing = self._closing({200: 7, 50: 1}, expense_ids=[(0, 0, {"name": "Cleaning", "amount": 50})])
        html, _type = self.env["ir.actions.report"]._render_qweb_html("branch_closing.report_closing", closing.ids)
        self.assertIn(closing.name, html.decode())
        self.assertIn("Cleaning", html.decode())
