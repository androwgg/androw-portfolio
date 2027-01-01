{
    "name": "Shift Clock",
    "version": "18.0.1.0.0",
    "summary": "Who came late, who did not come, and a month sheet that closes before the salaries",
    "author": "Androw Kaoud",
    "website": "https://androwgg.github.io/androw-portfolio/",
    "license": "LGPL-3",
    "category": "Human Resources/Attendances",
    "depends": ["androw_desk", "hr_attendance"],
    "data": ["security/groups.xml", "security/ir.model.access.csv", "views/shift_views.xml", "views/overview.xml"],
    "assets": {"web.assets_backend": ["shift_clock/static/src/overview/*"]},
    "application": True,
}
