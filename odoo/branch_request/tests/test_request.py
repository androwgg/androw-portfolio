from odoo.exceptions import UserError, ValidationError
from odoo.tests import TransactionCase, new_test_user, tagged


@tagged("post_install", "-at_install")
class TestRequest(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.clerk = new_test_user(cls.env, "req_clerk", groups="stock.group_stock_user")
        cls.manager = new_test_user(cls.env, "req_manager", groups="stock.group_stock_manager")
        Warehouse = cls.env["stock.warehouse"]
        cls.main = Warehouse.create({"name": "Main test", "code": "TMN"})
        cls.branch = Warehouse.create({"name": "Branch test", "code": "TBR", "supply_warehouse_id": cls.main.id})
        cls.beans, cls.cups = cls.env["product.product"].create([
            {"name": "Beans", "is_storable": True}, {"name": "Cups", "is_storable": True}])
        for product, qty in ((cls.beans, 20), (cls.cups, 5)):
            cls.env["stock.quant"]._update_available_quantity(product, cls.main.lot_stock_id, qty)

    def _request(self, *lines):
        return self.env["branch.request"].with_user(self.clerk).create({
            "branch_id": self.branch.id,
            "line_ids": [(0, 0, {"product_id": product.id, "requested": qty}) for product, qty in lines],
        })

    def _receive(self, picking):
        for move in picking.move_ids:
            move.quantity = move.product_uom_qty
            move.picked = True
        picking._action_done()

    def test_full_path_moves_the_stock(self):
        request = self._request((self.beans, 8))
        self.assertEqual((request.line_ids.available, request.line_ids.in_branch), (20, 0))
        request.action_send()
        request.with_user(self.manager).action_approve()
        picking = request.picking_id
        self.assertEqual(picking.state, "assigned")
        self.assertEqual(picking.location_id, self.main.lot_stock_id)
        self.assertEqual(picking.location_dest_id, self.branch.lot_stock_id)
        self._receive(picking.sudo())
        self.assertEqual(request.state, "done")
        self.env.invalidate_all()
        self.assertEqual((request.line_ids.available, request.line_ids.in_branch), (12, 8))

    def test_short_stock(self):
        request = self._request((self.beans, 8), (self.cups, 9))
        self.assertEqual(request.short_count, 1)
        request.action_send()
        boss = request.with_user(self.manager)
        with self.assertRaises(UserError):
            boss.action_approve()
        boss.action_fill_available()
        self.assertEqual(request.line_ids.mapped("approved"), [8, 5])
        boss.action_approve()
        self.assertEqual(sum(request.picking_id.move_ids.mapped("product_uom_qty")), 13)

    def test_reserved_stock_is_not_offered_twice(self):
        first, second = self._request((self.beans, 15)), self._request((self.beans, 15))
        first.action_send()
        first.with_user(self.manager).action_approve()
        self.env.invalidate_all()
        self.assertEqual(second.line_ids.available, 5)
        self.assertTrue(second.line_ids.is_short)

    def test_cancelled_transfer_reopens_the_request(self):
        request = self._request((self.beans, 3))
        request.action_send()
        request.with_user(self.manager).action_approve()
        request.picking_id.sudo().action_cancel()
        self.assertEqual(request.state, "sent")
        request.with_user(self.manager).action_approve()
        self.assertEqual(request.picking_id.state, "assigned")

    def test_rules(self):
        with self.assertRaises(UserError):
            self._request().action_send()
        request = self._request((self.beans, 3))
        request.action_send()
        with self.assertRaises(UserError):
            request.action_send()
        with self.assertRaises(UserError):
            request.action_approve()
        boss_lines = request.with_user(self.manager).line_ids
        with self.assertRaises(ValidationError):
            boss_lines.approved = 4
        for vals in ({"approved": 2}, {"requested": 9}):
            with self.assertRaises(UserError):
                request.line_ids.write(vals)
        with self.assertRaises(UserError):
            boss_lines.requested = 9
        for user in (self.clerk, self.manager):
            with self.assertRaises(UserError):
                request.with_user(user).write({"state": "approved"})
        boss_lines.approved = 0
        with self.assertRaises(UserError):
            request.with_user(self.manager).action_approve()
        with self.assertRaises(UserError):
            request.unlink()
        request.with_user(self.manager).action_refuse()
        self.assertEqual(request.state, "refused")
        with self.assertRaises(ValidationError):
            self.main.supply_warehouse_id = self.main
