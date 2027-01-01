from datetime import date, datetime

from freezegun import freeze_time

from odoo.exceptions import AccessError, UserError
from odoo.tests import TransactionCase, new_test_user, tagged

MONDAY = date(2026, 3, 2)


@tagged("post_install", "-at_install")
class TestShift(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.boss = new_test_user(cls.env, "shift_boss", groups="shift_clock.group_manager", tz="UTC")
        cls.worker = new_test_user(cls.env, "shift_worker", groups="base.group_user", tz="UTC")
        cls.env = cls.env(user=cls.boss)
        cls.env["hr.employee"].search([]).shift_id = False
        cls.day = cls.env["work.shift"].create({"name": "Day", "start": 9, "end": 17, "grace": 10})
        cls.night = cls.env["work.shift"].create({"name": "Night", "start": 22, "end": 6, "grace": 0})
        cls.sara, cls.omar = (cls.env["hr.employee"].create({"name": name, "tz": "UTC", "shift_id": shift.id, "shift_from": date(2026, 3, 1)})
                              for name, shift in (("Sara", cls.day), ("Omar", cls.night)))

    def _clock(self, person, start, end=None):
        return self.env["hr.attendance"].create({"employee_id": person.id, "check_in": start, "check_out": end})

    def _day(self, person, day=MONDAY):
        return person._shift_days(day, day)[person][0]

    @freeze_time("2026-03-10 12:00:00")
    def test_grace(self):
        self._clock(self.sara, datetime(2026, 3, 2, 9, 10), datetime(2026, 3, 2, 17))
        self._clock(self.sara, datetime(2026, 3, 3, 9, 11), datetime(2026, 3, 3, 17))
        self.assertEqual(self._day(self.sara)["state"], "ok")
        second = self._day(self.sara, date(2026, 3, 3))
        self.assertEqual((second["state"], second["late"]), ("late", 11))

    @freeze_time("2026-03-10 12:00:00")
    def test_night_shift_belongs_to_the_day_it_started(self):
        self.assertEqual(self.night.hours, 8)
        self._clock(self.omar, datetime(2026, 3, 3, 0, 30), datetime(2026, 3, 3, 6))
        night = self._day(self.omar)
        self.assertEqual((night["state"], night["late"], night["hours"]), ("late", 150, 5.5))
        self.assertEqual(self._day(self.omar, date(2026, 3, 3))["state"], "absent")

    @freeze_time("2026-03-02 09:05:00")
    def test_not_absent_before_the_grace_ends(self):
        self.assertEqual(self._day(self.sara)["state"], "later")
        with freeze_time("2026-03-02 09:11:00"):
            self.assertEqual(self._day(self.sara)["state"], "absent")

    @freeze_time("2026-03-10 12:00:00")
    def test_days_off_and_days_before_the_start(self):
        self.assertEqual(self._day(self.sara, date(2026, 3, 6))["state"], "off")
        self.assertEqual(self._day(self.sara, date(2026, 2, 26))["state"], "off")

    @freeze_time("2026-03-10 12:00:00")
    def test_excuse(self):
        self.env["shift.excuse"].create({"employee_id": self.sara.id, "date": MONDAY, "reason": "Doctor"})
        self.assertEqual(self._day(self.sara)["state"], "excused")
        self._clock(self.sara, datetime(2026, 3, 2, 11), datetime(2026, 3, 2, 17))
        day = self._day(self.sara)
        self.assertEqual((day["state"], day["late"], day["hours"]), ("excused", 0, 6))

    @freeze_time("2026-04-02 12:00:00")
    def test_month_sheet(self):
        self._clock(self.sara, datetime(2026, 3, 2, 9, 30), datetime(2026, 3, 2, 17))
        wrong = self._clock(self.sara, datetime(2026, 3, 31, 9))
        sheet = self.env["shift.sheet"].create({"month": date(2026, 3, 15)})
        self.assertEqual(sheet.month, date(2026, 3, 1))
        line = sheet.line_ids.filtered(lambda line: line.employee_id == self.sara)
        # 31 days less 4 Fridays is 27 working days
        self.assertEqual((line.came, line.late_days, line.late_minutes, line.absent), (2, 1, 30, 25))
        with self.assertRaises(UserError):
            sheet.action_close()
        wrong.check_out = datetime(2026, 3, 31, 17)
        sheet.action_close()
        with self.assertRaises(UserError):
            self.env["shift.excuse"].create({"employee_id": self.sara.id, "date": date(2026, 3, 9), "reason": "Late paper"})
        with self.assertRaises(UserError):
            sheet.action_fill()
        with self.assertRaises(UserError):
            sheet.unlink()

    @freeze_time("2026-03-10 12:00:00")
    def test_sheet_cannot_be_typed_or_closed_early(self):
        sheet = self.env["shift.sheet"].create({})
        with self.assertRaises(UserError):
            sheet.action_close()
        with self.assertRaises(UserError):
            sheet.state = "closed"
        with self.assertRaises(AccessError):
            sheet.line_ids[0].absent = 0
        with self.assertRaises(AccessError):
            self.env["shift.sheet"].with_user(self.worker).desk_data()

    @freeze_time("2026-03-10 12:00:00")
    def test_overview(self):
        self._clock(self.sara, datetime(2026, 3, 10, 9, 45))
        data = self.env["shift.sheet"].desk_data()
        row = next(row for row in data["people"] if row["id"] == self.sara.id)
        self.assertEqual((row["today"]["state"], row["today"]["late"], row["today"]["in"], row["today"]["out"]), ("late", 45, 585, False))
        self.assertEqual([day["state"] for day in row["days"]][10:13], ["later", "later", "off"])
