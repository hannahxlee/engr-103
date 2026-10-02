/* =========================================
   ENGR 103 Staff Portal — Script
   =========================================
   UPDATE CGI_BASE to match the live CGI account.
   ========================================= */

var CGI_BASE = 'https://cgi.stanford.edu/~class-engr103-1072/cgi-bin';

document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initEmailSection();
    handleHashNavigation();
    loadTutorialSchedule();
});

/* ----- API ----- */

function fetchJSON(url, options) {
    return fetch(url, Object.assign({ credentials: 'include' }, options || {}))
        .then(function (r) { return r.json(); });
}

/* ----- Grade Options ----- */
var GRADES   = ['', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'NP', 'I'];
var SPEECHES = ['narrative', 'informative', 'groupva', 'pitch', 'technical', 'final'];

var STUDENTS = {};

var SECTION_NAMES = {
    '1': 'Section 1 — T 8:30-11:20 AM',
    '2': 'Section 2 — T 6:00-8:50 PM',
    '3': 'Section 3 — TTh 6:00-7:20 PM',
    '4': 'Section 4 — TTh 7:30-8:50 PM',
    '5': 'Section 5 — W 11:30 AM-2:20 PM',
    '6': 'Section 6 — W 6:00-8:50 PM',
    '7': 'Section 7 — Th 6:00-8:50 PM'
};

/* ----- Navigation ----- */
function initNavigation() {
    var navLinks = document.querySelectorAll('.nav-link');
    var navToggle = document.getElementById('navToggle');
    var navList = document.getElementById('navList');

    navLinks.forEach(function (link) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            var section = this.getAttribute('data-section');
            showSection(section);
            navList.classList.remove('open');
            history.pushState(null, '', '#' + section);
        });
    });

    if (navToggle) {
        navToggle.addEventListener('click', function () {
            navList.classList.toggle('open');
        });
    }

    window.addEventListener('hashchange', handleHashNavigation);
}

function handleHashNavigation() {
    var hash = location.hash.substring(1);
    var valid = ['grades', 'tutorial-schedule', 'set-tutorials', 'email'];
    if (valid.indexOf(hash) !== -1) {
        showSection(hash);
    } else if (!hash) {
        showSection('grades');
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
    var target = document.getElementById(sectionId);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-link').forEach(function (link) {
        link.classList.remove('active');
        if (link.getAttribute('data-section') === sectionId) link.classList.add('active');
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ----- Grades ----- */
function createGradeSelect(studentIndex, speechIndex) {
    var sel = document.createElement('select');
    sel.className = 'grade-select';
    sel.setAttribute('data-student', studentIndex);
    sel.setAttribute('data-speech', SPEECHES[speechIndex]);

    GRADES.forEach(function (g) {
        var opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g || '—';
        sel.appendChild(opt);
    });

    sel.addEventListener('change', function () {
        if (this.value) {
            this.classList.add('graded');
        } else {
            this.classList.remove('graded');
        }
    });

    return sel;
}

function loadStudentsForGrading() {
    var section = document.getElementById('gradeSection').value;
    var wrapper = document.getElementById('gradesTableWrapper');
    var empty   = document.getElementById('gradesEmpty');
    var body    = document.getElementById('gradesBody');

    if (!section) { wrapper.style.display = 'none'; empty.style.display = 'block'; return; }

    body.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';
    wrapper.style.display = 'block';
    empty.style.display   = 'none';

    fetchJSON(CGI_BASE + '/get-students.pl?section=' + encodeURIComponent(section))
        .then(function (data) {
            var students = data.students || [];
            STUDENTS[section] = students.map(function (s) {
                return { name: (s.preferred || s.firstname) + ' ' + s.lastname, email: s.email, sunet: s.sunet };
            });
            renderGradesTable(section);
        })
        .catch(function () {
            body.innerHTML = '<tr><td colspan="7">Error loading students.</td></tr>';
        });
}

function renderGradesTable(section) {
    var body     = document.getElementById('gradesBody');
    var students = STUDENTS[section] || [];
    body.innerHTML = '';

    students.forEach(function (student, idx) {
        var tr = document.createElement('tr');
        var nameCell = document.createElement('td');
        nameCell.innerHTML = '<div class="student-name">' + escapeHtml(student.name) +
            '</div><div class="student-email">' + escapeHtml(student.email) + '</div>';
        tr.appendChild(nameCell);
        for (var s = 0; s < SPEECHES.length; s++) {
            var td = document.createElement('td');
            td.appendChild(createGradeSelect(idx, s));
            tr.appendChild(td);
        }
        body.appendChild(tr);
    });
}

function saveAllGrades() {
    var section  = document.getElementById('gradeSection').value;
    if (!section) { alert('Please select a section first.'); return; }

    var students = STUDENTS[section] || [];
    var selects  = document.querySelectorAll('#gradesTable .grade-select');
    var payload  = [];
    var gradeCount = 0;

    students.forEach(function (student, idx) {
        var entry = { sunet: student.sunet };
        SPEECHES.forEach(function (speech) {
            var sel = document.querySelector('[data-student="' + idx + '"][data-speech="' + speech + '"]');
            entry[speech] = sel ? sel.value : '';
            if (entry[speech]) gradeCount++;
        });
        payload.push(entry);
    });

    if (gradeCount === 0) { alert('No grades to save.'); return; }

    if (!confirm('Save ' + gradeCount + ' grade(s) for ' + SECTION_NAMES[section] + '?')) return;

    var formData = new FormData();
    formData.append('POSTDATA', JSON.stringify(payload));

    fetchJSON(CGI_BASE + '/save-grades.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) { alert('Grades saved successfully!'); }
            else { alert('Error: ' + (data.error || 'Could not save grades.')); }
        })
        .catch(function () { alert('Error: Could not reach the server.'); });
}

/* ----- Tutorial Schedule (live view) ----- */
function loadTutorialSchedule() {
    fetchJSON(CGI_BASE + '/get-tutorials.pl')
        .then(function (data) { renderSchedule(data.tutorials || []); })
        .catch(function () {
            var el = document.getElementById('scheduleCards');
            if (el) el.innerHTML = '<p>Unable to load tutorial schedule.</p>';
        });
}

function renderSchedule(tutorials) {
    var container = document.getElementById('scheduleCards');
    if (!container) return;

    if (!tutorials.length) {
        container.innerHTML = '<p class="section-desc">No tutorial slots have been set yet.</p>';
        return;
    }

    var byDay = {};
    var DAY_ORDER = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    tutorials.forEach(function (t) {
        var d = new Date(t.date + 'T12:00:00');
        var dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
        if (!byDay[dayName]) byDay[dayName] = [];
        byDay[dayName].push(t);
    });

    container.innerHTML = DAY_ORDER.filter(function (d) { return byDay[d]; }).map(function (day) {
        var slots = byDay[day].map(function (t) {
            var h = parseInt(t.time.split(':')[0]), m = t.time.split(':')[1];
            var ampm = h >= 12 ? 'PM' : 'AM';
            if (h > 12) h -= 12; if (h === 0) h = 12;
            var timeStr  = h + ':' + m + ' ' + ampm;
            var student  = t.studentSunet || '';
            var statusCls = student ? 'status-confirmed' : 'status-open';
            var statusLbl = student ? 'Confirmed' : 'Available';
            return '<div class="slot-card' + (student ? '' : ' slot-open') + '">' +
                '<div class="slot-time"><span class="time-main">' + timeStr + '</span>' +
                    (t.location ? '<span class="time-duration">' + escapeHtml(t.location) + '</span>' : '') +
                '</div>' +
                '<div class="slot-info"><span class="slot-student' + (student ? '' : ' empty') + '">' +
                    (student ? escapeHtml(student) : 'Open Slot') + '</span>' +
                    '<span class="slot-speech">Week ' + t.week + '</span>' +
                '</div>' +
                '<span class="slot-status ' + statusCls + '">' + statusLbl + '</span>' +
            '</div>';
        }).join('');
        return '<div class="schedule-day"><h3>' + day + '</h3><div class="slot-list">' + slots + '</div></div>';
    }).join('');
}

/* ----- Set Tutorials ----- */
function addTutorialBlock() {
    var day      = document.getElementById('tutorialDay').value;
    var start    = document.getElementById('tutorialStart').value;
    var end      = document.getElementById('tutorialEnd').value;
    var duration = document.getElementById('tutorialDuration').value;
    var location = document.getElementById('tutorialLocation').value.trim();
    var week     = document.getElementById('tutorialWeek') ? document.getElementById('tutorialWeek').value : '1';
    var date     = document.getElementById('tutorialDate') ? document.getElementById('tutorialDate').value : '';

    if (!start || !end) { alert('Please set both a start and end time.'); return; }
    if (start >= end)   { alert('End time must be after start time.'); return; }
    if (!location)      { alert('Please enter a location.'); return; }
    if (!date)          { alert('Please enter a date (YYYY-MM-DD).'); return; }

    var startMin  = timeToMinutes(start);
    var endMin    = timeToMinutes(end);
    var dur       = parseInt(duration);
    var slotCount = Math.floor((endMin - startMin) / dur);
    if (slotCount < 1) { alert('Time range too short for even one ' + duration + '-minute slot.'); return; }

    var formData = new FormData();
    formData.append('week',     week);
    formData.append('date',     date);
    formData.append('start',    start);
    formData.append('end',      end);
    formData.append('duration', duration);
    formData.append('location', location);

    fetchJSON(CGI_BASE + '/set-tutorials.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) {
                var startFmt = formatTime(start), endFmt = formatTime(end);
                alert('Added ' + data.added + ' tutorial slots on ' + day + ' from ' + startFmt + ' to ' + endFmt + '.');
                loadTutorialSchedule();
                addBlockToUI(day, start, end, duration, location, data.added, date);
            } else {
                alert('Error: ' + (data.error || 'Could not add slots.'));
            }
        })
        .catch(function () { alert('Error: Could not reach the server.'); });
}

function addBlockToUI(day, start, end, duration, location, slotCount, date) {
    var container = document.getElementById('currentSlots');
    var block = document.createElement('div');
    block.className = 'slot-block';
    block.dataset.blockId = 'block:' + date;
    block.innerHTML =
        '<div class="slot-block-info">' +
            '<strong>' + day + '</strong>' +
            '<span>' + formatTime(start) + ' - ' + formatTime(end) + '</span>' +
            '<span class="slot-meta">' + duration + ' min slots &middot; ' + escapeHtml(location) + '</span>' +
        '</div>' +
        '<div class="slot-block-details">' +
            '<span class="slot-count">' + slotCount + ' slots</span>' +
            '<span class="slot-filled">0 filled</span>' +
        '</div>' +
        '<button class="btn btn-small btn-danger" onclick="removeTutorialBlock(this)">Remove</button>';
    container.appendChild(block);
}

function removeTutorialBlock(btn) {
    var block    = btn.closest('.slot-block');
    var dayName  = block.querySelector('strong').textContent;
    var timeRange= block.querySelector('.slot-block-info span').textContent;
    var blockId  = block.dataset.blockId || '';

    if (!confirm('Remove tutorial block: ' + dayName + ' ' + timeRange + '?')) return;

    if (blockId) {
        var formData = new FormData();
        formData.append('action',  'remove');
        formData.append('blockId', blockId);
        fetchJSON(CGI_BASE + '/set-tutorials.pl', { method: 'POST', body: formData })
            .then(function (data) {
                if (data.success) { block.remove(); loadTutorialSchedule(); }
                else { alert('Error: ' + (data.error || 'Could not remove block.')); }
            })
            .catch(function () { alert('Error: Could not reach the server.'); });
    } else {
        block.remove();
    }
}

function timeToMinutes(t) {
    var parts = t.split(':');
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
}

function formatTime(t) {
    var parts = t.split(':');
    var h = parseInt(parts[0]);
    var m = parts[1];
    var ampm = h >= 12 ? 'PM' : 'AM';
    if (h > 12) h -= 12;
    if (h === 0) h = 12;
    return h + ':' + m + ' ' + ampm;
}

/* ----- Email ----- */
function initEmailSection() {
    var sectionSelect = document.getElementById('emailSection');
    if (sectionSelect) {
        sectionSelect.addEventListener('change', function () {
            var preview = document.getElementById('recipientPreview');
            var countSpan = preview.querySelector('.recipient-count');
            var val = this.value;

            if (!val) {
                preview.style.display = 'none';
                return;
            }

            var count = 0;
            if (val === 'all') {
                Object.keys(STUDENTS).forEach(function (k) { count += STUDENTS[k].length; });
                countSpan.textContent = 'Sending to all sections (' + count + ' students)';
            } else {
                count = (STUDENTS[val] || []).length;
                countSpan.textContent = 'Sending to ' + SECTION_NAMES[val] + ' (' + count + ' students)';
            }
            preview.style.display = 'block';
        });
    }
}

function previewEmail() {
    var section = document.getElementById('emailSection').value;
    var subject = document.getElementById('emailSubject').value.trim();
    var body = document.getElementById('emailBody').value.trim();

    if (!section) { alert('Please select a section.'); return; }
    if (!subject) { alert('Please enter a subject.'); return; }
    if (!body) { alert('Please enter a message.'); return; }

    var recipients;
    if (section === 'all') {
        recipients = 'All Sections (all students)';
    } else {
        var students = STUDENTS[section] || [];
        recipients = SECTION_NAMES[section] + ' — ' + students.map(function (s) { return s.email; }).join(', ');
    }

    document.getElementById('previewTo').textContent = recipients;
    document.getElementById('previewSubject').textContent = subject;
    document.getElementById('previewBody').textContent = body;
    document.getElementById('emailPreviewModal').style.display = 'flex';
}

function closePreview() {
    document.getElementById('emailPreviewModal').style.display = 'none';
}

function sendEmail(e) {
    if (e && e.preventDefault) e.preventDefault();

    var section = document.getElementById('emailSection').value;
    var subject = document.getElementById('emailSubject').value.trim();
    var body    = document.getElementById('emailBody').value.trim();
    var copyMe  = document.getElementById('emailCopyMe').checked ? '1' : '';

    if (!section) { alert('Please select a section.'); return; }
    if (!subject) { alert('Please enter a subject.'); return; }
    if (!body)    { alert('Please enter a message.'); return; }

    closePreview();

    var formData = new FormData();
    formData.append('section', section);
    formData.append('subject', subject);
    formData.append('body',    body);
    formData.append('copyMe',  copyMe);

    fetchJSON(CGI_BASE + '/send-email.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) {
                alert('Email sent successfully to ' + data.sent + ' recipient(s)!');
                document.getElementById('emailSubject').value = '';
                document.getElementById('emailBody').value    = '';
            } else {
                alert('Error: ' + (data.error || 'Could not send email.'));
            }
        })
        .catch(function () { alert('Error: Could not reach the server.'); });
}

/* ----- Util ----- */
function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}
