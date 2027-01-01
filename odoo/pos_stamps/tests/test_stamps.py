from odoo.addons.point_of_sale.tests.common import TestPoSCommon
from odoo.exceptions import AccessError
from odoo.tests import new_test_user, tagged


@tagged("post_install", "-at_install")
class TestStamps(TestPoSCommon):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.config = cls.basic_config
        cls.config.stamps_needed = 5
        cls.latte = cls.create_product("Latte", cls.categ_basic, 50, 20)
        cls.latte.gives_stamp = True
        cls.cake = cls.create_product("Cake", cls.categ_basic, 70, 30)
        cls.guest = cls.env["res.partner"].create({"name": "Guest"})

    def setUp(self):
        super().setUp()
        self.open_new_session()

    def _sell(self, lines, partner=None, free=0):
        """Save an order the way the till does."""
        data = self.create_ui_order_data(lines, customer=partner)
        if free:
            reward = next(line for line in data["lines"] if line[2]["product_id"] == self.latte.id)
            reward[2].update(is_stamp_reward=True, discount=100, price_subtotal=0, price_subtotal_incl=0)
            data.update(amount_total=data["amount_total"] - 50 * free, amount_paid=data["amount_paid"] - 50 * free)
            data["payment_ids"][0][2]["amount"] -= 50 * free
        result = self.env["pos.order"].sync_from_ui([data])
        return self.env["pos.order"].browse(result["pos.order"][0]["id"]), data

    def test_only_paid_cups_give_stamps(self):
        self._sell([(self.latte, 3), (self.cake, 2)], self.guest)
        self.assertEqual(self.guest.stamp_balance, 3)
        self._sell([(self.latte, 2)])
        self._sell([(self.cake, 4)], self.guest)
        self.assertEqual(self.guest.stamp_balance, 3)

    def test_free_cup_costs_a_full_card(self):
        self._sell([(self.latte, 6)], self.guest)
        order, _data = self._sell([(self.latte, 1), (self.cake, 1)], self.guest, free=1)
        self.assertEqual(order.amount_total, 70)
        self.assertEqual(self.guest.stamp_balance, 1)
        self.assertEqual(self.guest.stamp_move_ids.mapped("quantity"), [-5, 6])

    def test_uncovered_free_cup_is_flagged(self):
        covered, _data = self._sell([(self.latte, 7)], self.guest)
        first, _data = self._sell([(self.latte, 1)], self.guest, free=1)
        second, _data = self._sell([(self.latte, 1)], self.guest, free=1)
        self.assertEqual(self.guest.stamp_balance, -3)
        self.assertFalse((covered | first).message_ids.filtered("body"))
        self.assertTrue(second.message_ids.filtered("body"))

    def test_order_sent_twice_is_stamped_once(self):
        order, data = self._sell([(self.latte, 4)], self.guest)
        self.env["pos.order"].sync_from_ui([data])
        order._stamp_card()
        self.assertEqual(self.guest.stamp_balance, 4)

    def test_refund_takes_the_stamps_back(self):
        order, _data = self._sell([(self.latte, 4)], self.guest)
        refund = self.env["pos.order"].browse(order.refund()["res_id"])
        self.env["pos.make.payment"].with_context(active_ids=refund.ids, active_id=refund.id).create({
            "amount": refund.amount_total, "payment_method_id": self.cash_pm1.id}).check()
        self.assertEqual(refund.state, "paid")
        self.assertEqual(self.guest.stamp_balance, 0)

    def test_switched_off(self):
        self.config.stamps_needed = 0
        self._sell([(self.latte, 4)], self.guest)
        self.assertEqual(self.guest.stamp_balance, 0)

    def test_cashier_cannot_add_stamps_by_hand(self):
        cashier = new_test_user(self.env, "stamp_cashier", groups="point_of_sale.group_pos_user")
        with self.assertRaises(AccessError):
            self.env["stamp.move"].with_user(cashier).create({"partner_id": self.guest.id, "quantity": 10})
