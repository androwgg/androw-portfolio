from datetime import datetime, time, timedelta

import pytz

from odoo.exceptions import AccessError, UserError, ValidationError
from odoo.tests import HttpCase, TransactionCase, new_test_user, tagged

CAIRO = pytz.timezone("Africa/Cairo")


def at(hour, minute=0, days=0):
    """A Cairo wall-clock time today, as the naive UTC value Odoo stores."""
    day = datetime.now(CAIRO).date() + timedelta(days=days)
    return CAIRO.localize(datetime.combine(day, time(hour, minute))).astimezone(pytz.utc).replace(tzinfo=None)


class QueueCommon:

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.env.company.partner_id.tz = "Africa/Cairo"
        cls.desk = new_test_user(cls.env, "queue_desk", groups="clinic_queue.group_reception", tz="Africa/Cairo")
        cls.doctor = cls.env["clinic.doctor"].create({"name": "Dr. Test", "visit_minutes": 20})
        cls.patients = cls.env["res.partner"].create([{"name": f"Secret Patient {n}"} for n in range(5)])

    def _visit(self, start, who=0, **vals):
        return self.env["clinic.appointment"].with_user(self.desk).create({
            "doctor_id": self.doctor.id, "patient_id": self.patients[who].id, "start": start, **vals})


@tagged("post_install", "-at_install")
class TestQueue(QueueCommon, TransactionCase):

    def test_clash(self):
        first = self._visit(at(10))
        self.assertEqual(first.stop - first.start, timedelta(minutes=20))
        self._visit(at(10, 20), 1)
        self._visit(at(9, 40), 2)
        for start, minutes in ((at(10, 10), 5), (at(9, 50), 60), (at(10), 20)):
            with self.assertRaises(ValidationError):
                self._visit(start, 3, minutes=minutes)
        other = self.env["clinic.doctor"].create({"name": "Dr. Other"})
        self._visit(at(10), 3, doctor_id=other.id)
        first.action_missed()
        self._visit(at(10), 4)

    def test_numbers_follow_arrival(self):
        late, early = self._visit(at(12)), self._visit(at(9), 1)
        late.action_arrive()
        early.action_arrive()
        self.assertEqual((late.number, early.number), (1, 2))
        with self.assertRaises(UserError):
            late.action_arrive()
        with self.assertRaises(UserError):
            self._visit(at(9, days=1), 2).action_arrive()

    def test_day_starts_at_local_midnight(self):
        edge = self._visit(at(0, 5))
        night = self._visit(at(23, 30), 1)
        tomorrow = self._visit(at(0, 5, days=1), 2)
        domain = self.env["clinic.appointment"].with_user(self.desk)._day_domain(datetime.now(CAIRO).date())
        found = self.env["clinic.appointment"].search([("doctor_id", "=", self.doctor.id), *domain])
        self.assertEqual(found, edge | night)
        self.assertNotIn(tomorrow, found)

    def test_calling_in_finishes_the_previous(self):
        one, two = self._visit(at(10)), self._visit(at(11), 1)
        with self.assertRaises(UserError):
            one.action_call()
        (one | two).action_arrive()
        one.action_call()
        two.action_call()
        self.assertEqual((one.state, two.state), ("done", "inside"))
        two.action_done()
        with self.assertRaises(UserError):
            two.action_done()

    def test_reception_cannot_touch_doctors(self):
        with self.assertRaises(AccessError):
            self.doctor.with_user(self.desk).visit_minutes = 5
        with self.assertRaises(AccessError):
            self._visit(at(10)).unlink()


@tagged("post_install", "-at_install")
class TestScreen(QueueCommon, HttpCase):

    def test_screen_is_private(self):
        one, two = self._visit(at(10)), self._visit(at(11), 1)
        (one | two).action_arrive()
        one.action_call()
        token = self.doctor.screen_token
        page = self.url_open(f"/clinic/screen/{token}")
        self.assertEqual(page.status_code, 200)
        self.assertNotIn("Secret Patient", page.text)
        data = self.url_open(f"/clinic/screen/{token}/data").json()
        self.assertEqual((data["now"], data["next"], data["waiting"], data["minutes"]), (1, [2], 1, 20))
        self.assertEqual(self.url_open("/clinic/screen/wrong").status_code, 404)
        self.doctor.action_new_screen_link()
        self.env.flush_all()
        self.assertEqual(self.url_open(f"/clinic/screen/{token}").status_code, 404)
