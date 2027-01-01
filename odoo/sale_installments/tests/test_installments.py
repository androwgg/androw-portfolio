from odoo import fields
from odoo.exceptions import UserError, ValidationError
from odoo.tests import TransactionCase, new_test_user, tagged


@tagged("post_install", "-at_install")
class TestInstallments(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.seller = new_test_user(cls.env, "inst_seller", groups="sales_team.group_sale_salesman")
        cls.other = new_test_user(cls.env, "inst_other", groups="sales_team.group_sale_salesman")
        cls.partner = cls.env["res.partner"].create({"name": "Customer"})
        cls.product = cls.env["product.product"].create({"name": "Fridge", "list_price": 10000, "taxes_id": False})
        cls.order = cls._order(10000)

    @classmethod
    def _order(cls, price):
        order = cls.env["sale.order"].with_user(cls.seller).create({
            "partner_id": cls.partner.id,
            "order_line": [(0, 0, {"product_id": cls.product.id, "product_uom_qty": 1, "price_unit": price})],
        })
        order.action_confirm()
        return order

    def _plan(self, order, **vals):
        plan = self.env["sale.installment.plan"].with_user(self.seller).create({"order_id": order.id, **vals})
        plan.action_create_plan()
        return order.installment_ids.sorted("sequence")

    def test_split_is_exact(self):
        for total, months, down in [(10000, 7, 0), (9999.99, 12, 1000), (100, 60, 0), (37, 60, 0), (5000, 1, 250)]:
            order = self._order(total)
            lines = self._plan(order, months=months, down_payment=down)
            self.assertEqual(len(lines), months + bool(down))
            self.assertAlmostEqual(sum(lines.mapped("amount")), order.amount_total, 2, f"{total} over {months}")
            self.assertTrue(all(line.amount > 0 for line in lines))

    def test_month_end(self):
        lines = self._plan(self.order, months=3, first_date="2027-01-31")
        self.assertEqual([str(d) for d in lines.mapped("due_date")], ["2027-01-31", "2027-02-28", "2027-03-31"])

    def test_down_payment_is_collected(self):
        lines = self._plan(self.order, months=4, down_payment=2000)
        self.assertEqual(lines[0].status, "paid")
        self.assertEqual(self.order.installment_due, 8000)

    def test_late_and_search(self):
        line = self._plan(self.order, months=2)[0]
        today = fields.Date.context_today(line)
        for days, late, status in [(3, 3, "late"), (1, 1, "late"), (0, 0, "due"), (-7, 0, "due"), (-8, 0, "later")]:
            line.due_date = fields.Date.subtract(today, days=days) if days >= 0 else fields.Date.add(today, days=-days)
            self.assertEqual((line.days_late, line.status), (late, status))
            self.assertEqual(line in self.env["sale.installment"].search([("days_late", ">", 0)]), late > 0)
            self.assertEqual(line in self.env["sale.installment"].search([("days_late", ">=", 3)]), late >= 3)
        line.due_date = fields.Date.subtract(today, days=5)
        line.action_collect()
        self.assertEqual(line.days_late, 0)
        self.assertNotIn(line, self.env["sale.installment"].search([("days_late", ">", 0)]))

    def test_partial_and_over_payment(self):
        line = self._plan(self.order, months=4)[0]
        line._collect(1000)
        self.assertEqual((line.residual, line.paid_date), (1500, False))
        with self.assertRaises(UserError):
            line._collect(1501)
        line._collect(1500)
        self.assertTrue(line.paid_date)
        with self.assertRaises(UserError):
            line.action_collect()

    def test_money_cannot_be_typed_in(self):
        line = self._plan(self.order, months=4)[0]
        with self.assertRaises(UserError):
            line.with_user(self.seller).write({"paid": 2500})
        line.with_user(self.seller).action_collect()
        self.assertEqual(line.paid, 2500)

    def test_reminder_runs_once(self):
        line = self._plan(self.order, months=2)[0]
        line.due_date = fields.Date.subtract(fields.Date.today(), days=10)
        self.env["sale.installment"]._cron_remind()
        self.env["sale.installment"]._cron_remind()
        self.assertEqual(len(line.activity_ids), 1)
        self.assertEqual(line.activity_ids.user_id, self.seller)
        line.action_collect()
        self.assertFalse(line.activity_ids)

    def test_plan_rules(self):
        quote = self.order.copy()
        with self.assertRaises(UserError):
            quote.action_plan_installments()
        with self.assertRaises(ValidationError):
            self._plan(self.order, months=0)
        with self.assertRaises(ValidationError):
            self._plan(self.order, months=3, down_payment=10000)
        lines = self._plan(self.order, months=3)
        with self.assertRaises(ValidationError):
            lines[0].amount = 99999
        lines[0].action_collect()
        with self.assertRaises(UserError):
            self._plan(self.order, months=5)
        with self.assertRaises(UserError):
            self.order._action_cancel()

    def test_seller_sees_own_installments(self):
        lines = self._plan(self.order, months=3)
        self.assertEqual(self.env["sale.installment"].with_user(self.seller).search([("order_id", "=", self.order.id)]), lines)
        self.assertFalse(self.env["sale.installment"].with_user(self.other).search([("order_id", "=", self.order.id)]))

    def test_schedule_prints(self):
        self._plan(self.order, months=3)
        html, _type = self.env["ir.actions.report"]._render_qweb_html("sale_installments.report_schedule", self.order.ids)
        self.assertIn(self.order.name, html.decode())
