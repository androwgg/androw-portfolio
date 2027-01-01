import re

from odoo.exceptions import UserError, ValidationError
from odoo.tests import HttpCase, TransactionCase, new_test_user, tagged


class GarageSetup:

    @classmethod
    def _prepare(cls):
        cls.desk = new_test_user(cls.env, "garage_desk", groups="garage_jobs.group_user")
        cls.env = cls.env(user=cls.desk)
        cls.lift = cls.env["garage.bay"].sudo().create({"name": "Lift 1"})
        owner = cls.env["res.partner"].sudo().create({"name": "Owner", "phone": "1"})
        cls.car, cls.other = (cls.env["garage.car"].create({"plate": plate, "model": "Lancer", "owner_id": owner.id}) for plate in ("A 1", "B 2"))

    def _job(self, car=None, **vals):
        return self.env["garage.job"].create({"car_id": (car or self.car).id, "line_ids": [
            (0, 0, {"name": "Brake pads", "kind": "part", "price": 900, "urgent": True}), (0, 0, {"name": "Polish", "price": 400})], **vals})


@tagged("post_install", "-at_install")
class TestGarage(TransactionCase, GarageSetup):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls._prepare()

    def test_one_car_on_a_lift(self):
        first = self._job(bay_id=self.lift.id)
        with self.assertRaises(ValidationError):
            self._job(self.other, bay_id=self.lift.id)
        first.action_ask()
        first._answer(first.line_ids.ids, "Owner")
        first.action_ready()
        self._job(self.other, bay_id=self.lift.id)
        first.action_deliver()
        self.assertFalse(first.bay_id)

    def test_owner_pays_only_for_what_they_approved(self):
        job = self._job()
        self.assertEqual((job.asked_total, job.total), (1300, 0))
        job.action_ask()
        job._answer({job.line_ids.filtered("urgent").id}, "Owner")
        self.assertEqual((job.state, job.total, job.unanswered), ("working", 900, 0))

    def test_extra_work_needs_a_new_answer(self):
        job = self._job()
        job.action_ask()
        job._answer(job.line_ids.ids, "Owner")
        job.line_ids = [(0, 0, {"name": "Found a leak", "price": 250})]
        with self.assertRaises(UserError):
            job.action_ready()
        job.action_ask()
        job._answer(set(), "Owner")
        self.assertEqual(job.total, 1300)
        job.action_ready()

    def test_answers_and_steps_cannot_be_typed_in(self):
        job = self._job()
        for write in (lambda: job.write({"state": "ready"}), lambda: job.line_ids[0].write({"answer": "yes"}),
                      lambda: self.env["garage.job"].create({"car_id": self.car.id, "state": "ready"})):
            with self.assertRaises(UserError):
                write()
        job.action_ask()
        with self.assertRaises(UserError):
            job.line_ids[0].price = 1
        job._answer(job.line_ids.ids, "Owner")
        with self.assertRaises(UserError):
            job.line_ids[0].price = 1

    def test_marks(self):
        job = self._job(marks=[{"x": 20, "y": 30.5, "kind": "dent"}])
        for bad in ([{"x": 120, "y": 1, "kind": "dent"}], [{"x": 1, "y": 1, "kind": "<b>"}], {"x": 1}):
            with self.assertRaises(ValidationError):
                job.marks = bad
        job.action_ask()
        with self.assertRaises(UserError):
            job.marks = []

    def test_kilometers_never_go_back(self):
        self._job(kilometers=90000)
        with self.assertRaises(ValidationError):
            self._job(kilometers=80000)

    def test_overview(self):
        job = self._job(bay_id=self.lift.id)
        data = self.env["garage.job"].desk_data()
        self.assertEqual([bay["job"]["id"] for bay in data["bays"] if bay["id"] == self.lift.id], [job.id])
        self.assertIn("garage_jobs.menu_root", [tile["menu"] for tile in self.env["desk.home"].data()["tiles"]])


@tagged("post_install", "-at_install")
class TestQuotePage(HttpCase, GarageSetup):

    def setUp(self):
        super().setUp()
        type(self)._prepare.__func__(self)

    def test_the_owner_answers_once(self):
        job = self._job()
        job.action_ask()
        url = f"/garage/quote/{job.token}"
        page = self.url_open(url)
        self.assertEqual(page.status_code, 200)
        self.assertIn("no-store", page.headers["Cache-Control"])
        csrf = re.search(r'name="csrf_token" value="([^"]+)"', page.text).group(1)
        line = job.line_ids.filtered("urgent")
        nameless = self.url_open(url, data={"csrf_token": csrf, "name": "  ", f"line_{line.id}": "on"})
        self.assertIn('role="alert"', nameless.text)
        self.assertEqual(job.state, "waiting")
        self.url_open(url, data={"csrf_token": csrf, "name": "Mona", f"line_{line.id}": "on"})
        self.env.invalidate_all()
        self.assertEqual((job.state, job.total, job.answered_by), ("working", 900, "Mona"))
        self.assertEqual(self.url_open(url).status_code, 404)
        self.assertEqual(self.url_open("/garage/quote/guess").status_code, 404)
