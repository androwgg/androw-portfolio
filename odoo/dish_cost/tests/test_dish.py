from psycopg2 import IntegrityError

from odoo.exceptions import AccessError, ValidationError
from odoo.tests import TransactionCase, new_test_user, tagged
from odoo.tools import mute_logger


@tagged("post_install", "-at_install")
class TestDish(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.chef = new_test_user(cls.env, "chef", groups="dish_cost.group_manager")
        cls.waiter = new_test_user(cls.env, "kitchen_reader", groups="dish_cost.group_user")
        cls.env = cls.env(user=cls.chef)
        item = cls.env["kitchen.ingredient"]
        cls.meat = item.create({"name": "Meat", "pack_size": 1000, "pack_price": 400, "waste": 20})
        cls.tomato = item.create({"name": "Tomato", "pack_size": 1000, "pack_price": 20})
        cls.bread = item.create({"name": "Bread", "unit": "piece", "pack_size": 10, "pack_price": 30})
        cls.sauce = cls.env["kitchen.dish"].create({"name": "Sauce", "is_base": True, "makes": 500, "line_ids": [(0, 0, {"ingredient_id": cls.tomato.id, "quantity": 1000})]})
        cls.burger = cls.env["kitchen.dish"].create({"name": "Burger", "price": 200, "line_ids": [
            (0, 0, {"ingredient_id": cls.meat.id, "quantity": 120}), (0, 0, {"ingredient_id": cls.bread.id, "quantity": 1}), (0, 0, {"base_id": cls.sauce.id, "quantity": 50})]})

    def test_waste_makes_it_dearer(self):
        self.assertAlmostEqual(self.meat.unit_cost, 0.5)

    def test_cost_with_a_sauce(self):
        self.assertAlmostEqual(self.burger.cost, 60 + 3 + 2)
        self.assertEqual((self.burger.status, self.burger.suggested), ("tight", 220))

    def test_price_change_reaches_the_dish(self):
        self.tomato.pack_price = 120
        self.assertAlmostEqual(self.burger.cost, 60 + 3 + 12)
        self.assertEqual(self.tomato.price_ids.mapped("price"), [120, 20])
        self.assertAlmostEqual(self.tomato.change, 500)
        self.tomato.waste = 5
        self.assertEqual(len(self.tomato.price_ids), 2)

    def test_suggested_price_rounds_up(self):
        self.burger.target = 32.5
        self.assertEqual(self.burger.suggested, 200)
        self.burger.target = 32
        self.assertEqual(self.burger.suggested, 205)
        self.burger.action_use_suggested()
        self.assertEqual(self.burger.status, "good")

    def test_a_dish_cannot_contain_itself(self):
        second = self.env["kitchen.dish"].create({"name": "Mix", "is_base": True, "makes": 100, "line_ids": [(0, 0, {"base_id": self.sauce.id, "quantity": 10})]})
        with self.assertRaises(ValidationError):
            self.sauce.line_ids = [(0, 0, {"base_id": second.id, "quantity": 5})]
        with self.assertRaises(ValidationError):
            self.sauce.line_ids = [(0, 0, {"base_id": self.burger.id, "quantity": 5})]

    def test_parts_add_up(self):
        parts = self.burger._parts()
        self.assertAlmostEqual(sum(parts.values()), self.burger.cost)
        self.assertAlmostEqual(parts[self.tomato], 2)
        row = next(row for row in self.env["kitchen.dish"].desk_data()["dishes"] if row["id"] == self.burger.id)
        self.assertEqual(row["parts"][0]["name"], "Meat")

    @mute_logger("odoo.sql_db")
    def test_wrong_numbers(self):
        for vals in ({"waste": 100}, {"pack_size": 0}):
            with self.assertRaises(IntegrityError), self.cr.savepoint():
                self.meat.write(vals)
                self.env.flush_all()
        with self.assertRaises(AccessError):
            self.meat.with_user(self.waiter).write({"pack_price": 1})
