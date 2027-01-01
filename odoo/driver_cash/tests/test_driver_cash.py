import re

from odoo.exceptions import UserError, ValidationError
from odoo.tests import HttpCase, TransactionCase, new_test_user, tagged


class DriverSetup:

    @classmethod
    def _prepare(cls):
        cls.manager = new_test_user(cls.env, "delivery_boss", groups="driver_cash.group_manager")
        cls.clerk = new_test_user(cls.env, "delivery_clerk", groups="driver_cash.group_user")
        cls.env = cls.env(user=cls.clerk)
        cls.driver, cls.second = (cls.env["delivery.driver"].with_user(cls.manager).create({"name": name}).with_user(cls.clerk) for name in ("Sami", "Nour"))

    def _run(self, driver=None):
        return self.env["delivery.run"].create({"driver_id": (driver or self.driver).id, "parcel_ids": [
            (0, 0, {"customer": "A", "amount": 300}), (0, 0, {"customer": "B", "amount": 200}), (0, 0, {"customer": "C", "amount": 150, "by_card": True})]})


@tagged("post_install", "-at_install")
class TestDriverCash(TransactionCase, DriverSetup):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls._prepare()

    def test_only_delivered_cash_orders_count(self):
        run = self._run()
        one, two, card = run.parcel_ids
        (one | card).write({"state": "delivered"})
        two._report("returned", "Nobody home")
        self.assertEqual((run.cash_due, run.open_count), (300, 0))
        run.action_settle_exact()
        self.assertEqual((run.state, run.difference, run.settled_by_id), ("settled", 0, self.clerk))

    def test_cannot_settle_with_orders_out(self):
        with self.assertRaises(UserError):
            self._run().action_settle()

    def test_difference_needs_a_reason_and_stays_on_the_driver(self):
        run = self._run()
        run.parcel_ids.write({"state": "delivered"})
        run.cash_in = 450
        with self.assertRaises(UserError):
            run.action_settle()
        run.reason = "Gave change twice"
        run.action_settle()
        self.assertEqual(self.driver.balance, 50)

    def test_settled_run_is_closed(self):
        run = self._run()
        run.parcel_ids.write({"state": "delivered"})
        run.action_settle_exact()
        for write in (lambda: run.write({"cash_in": 1}), lambda: run.parcel_ids[0].write({"amount": 1}), lambda: run.parcel_ids[0].unlink(),
                      lambda: run.write({"state": "out"}), lambda: self.env["delivery.parcel"].create({"run_id": run.id, "customer": "D", "amount": 5})):
            with self.assertRaises(UserError):
                write()

    def test_one_open_run_for_a_driver(self):
        self._run()
        with self.assertRaises(ValidationError):
            self._run()
        self._run(self.second)

    def test_return_needs_a_reason(self):
        with self.assertRaises(UserError):
            self._run().parcel_ids[0]._report("returned", "  ")

    def test_overview(self):
        run = self._run()
        run.parcel_ids[0].state = "delivered"
        row = next(row for row in self.env["delivery.run"].desk_data()["runs"] if row["id"] == run.id)
        self.assertEqual((row["due"], row["open"]), (300, 2))


@tagged("post_install", "-at_install")
class TestDriverPage(HttpCase, DriverSetup):

    def setUp(self):
        super().setUp()
        type(self)._prepare.__func__(self)

    def test_a_driver_reports_only_their_own_orders(self):
        run, other = self._run(), self._run(self.second)
        url = f"/driver/{self.driver.token}"
        csrf = re.search(r'name="csrf_token" value="([^"]+)"', self.url_open(url).text).group(1)
        self.url_open(f"{url}/{run.parcel_ids[0].id}", data={"csrf_token": csrf, "result": "delivered"})
        self.env.invalidate_all()
        self.assertEqual(run.cash_due, 300)
        self.assertEqual(self.url_open(f"{url}/{other.parcel_ids[0].id}", data={"csrf_token": csrf, "result": "delivered"}).status_code, 404)
        self.assertIn('role="alert"', self.url_open(f"{url}/{run.parcel_ids[1].id}", data={"csrf_token": csrf, "result": "returned"}).text)
        self.driver.with_user(self.manager).action_new_link()
        self.assertEqual(self.url_open(url).status_code, 404)
