/* =========================================
   ENGR 103 Staff Portal — Script
   ========================================= */

document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initEmailSection();
    handleHashNavigation();
});

/* ----- Grade Options ----- */
var GRADES = ['', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F', 'NP', 'I'];
var SPEECHES = ['narrative', 'informative', 'groupva', 'pitch', 'technical', 'final'];

/* Sample student data per section */
var STUDENTS = {
    '1': [
        { name: 'Alice Chen', email: 'achen@stanford.edu' },
        { name: 'Bob Martinez', email: 'bmartinez@stanford.edu' },
        { name: 'Claire Dubois', email: 'cdubois@stanford.edu' },
        { name: 'David Park', email: 'dpark@stanford.edu' },
        { name: 'Elena Rossi', email: 'erossi@stanford.edu' }
    ],
    '2': [
        { name: 'Fiona Wang', email: 'fwang@stanford.edu' },
        { name: 'George Adams', email: 'gadams@stanford.edu' },
        { name: 'Hannah Lee', email: 'hhannah@stanford.edu' },
        { name: 'Isaac Nguyen', email: 'inguyen@stanford.edu' },
        { name: 'Julia Fernandez', email: 'jfernandez@stanford.edu' }
    ],
    '3': [
        { name: 'Kevin O\'Brien', email: 'kobrien@stanford.edu' },
        { name: 'Lily Zhang', email: 'lzhang@stanford.edu' },
        { name: 'Marco Silva', email: 'msilva@stanford.edu' },
        { name: 'Nadia Petrov', email: 'npetrov@stanford.edu' }
    ],
    '4': [
        { name: 'Omar Hassan', email: 'ohassan@stanford.edu' },
        { name: 'Priya Sharma', email: 'psharma@stanford.edu' },
        { name: 'Quinn Taylor', email: 'qtaylor@stanford.edu' },
        { name: 'Rachel Kim', email: 'rkim@stanford.edu' }
    ],
    '5': [
        { name: 'Samuel Johnson', email: 'sjohnson@stanford.edu' },
        { name: 'Tanya Ivanova', email: 'tivanova@stanford.edu' },
        { name: 'Umar Diallo', email: 'udiallo@stanford.edu' }
    ],
    '6': [
        { name: 'Victoria Chang', email: 'vchang@stanford.edu' },
        { name: 'William Brown', email: 'wbrown@stanford.edu' },
        { name: 'Xin Li', email: 'xinli@stanford.edu' }
    ],
    '7': [
        { name: 'Yuki Tanaka', email: 'ytanaka@stanford.edu' },
        { name: 'Zara Ahmed', email: 'zahmed@stanford.edu' },
        { name: 'James Kim', email: 'jkim@stanford.edu' },
        { name: 'Maria Lopez', email: 'mlopez@stanford.edu' }
    ]
};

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
    var empty = document.getElementById('gradesEmpty');
    var body = document.getElementById('gradesBody');

    if (!section) {
        wrapper.style.display = 'none';
        empty.style.display = 'block';
        return;
    }

    var students = STUDENTS[section] || [];
    body.innerHTML = '';

    students.forEach(function (student, idx) {
        var tr = document.createElement('tr');

        // Name cell
        var nameCell = document.createElement('td');
        nameCell.innerHTML = '<div class="student-name">' + student.name + '</div><div class="student-email">' + student.email + '</div>';
        tr.appendChild(nameCell);

        // Grade cells
        for (var s = 0; s < SPEECHES.length; s++) {
            var td = document.createElement('td');
            td.appendChild(createGradeSelect(idx, s));
            tr.appendChild(td);
        }

        body.appendChild(tr);
    });

    wrapper.style.display = 'block';
    empty.style.display = 'none';
}

function saveAllGrades() {
    var section = document.getElementById('gradeSection').value;
    if (!section) {
        alert('Please select a section first.');
        return;
    }

    var selects = document.querySelectorAll('#gradesTable .grade-select');
    var gradeCount = 0;
    selects.forEach(function (sel) {
        if (sel.value) gradeCount++;
    });

    if (gradeCount === 0) {
        alert('No grades to save. Please assign at least one grade.');
        return;
    }

    if (confirm('Save ' + gradeCount + ' grade(s) for ' + SECTION_NAMES[section] + '?')) {
        alert('Grades saved successfully!');
    }
}

/* ----- Set Tutorials ----- */
function addTutorialBlock() {
    var day = document.getElementById('tutorialDay').value;
    var start = document.getElementById('tutorialStart').value;
    var end = document.getElementById('tutorialEnd').value;
    var duration = document.getElementById('tutorialDuration').value;
    var location = document.getElementById('tutorialLocation').value.trim();

    if (!start || !end) {
        alert('Please set both a start and end time.');
        return;
    }

    if (start >= end) {
        alert('End time must be after start time.');
        return;
    }

    if (!location) {
        alert('Please enter a location.');
        return;
    }

    // Calculate slots
    var startMin = timeToMinutes(start);
    var endMin = timeToMinutes(end);
    var dur = parseInt(duration);
    var slotCount = Math.floor((endMin - startMin) / dur);

    if (slotCount < 1) {
        alert('The time range is too short for even one slot at ' + duration + ' minutes.');
        return;
    }

    var startFormatted = formatTime(start);
    var endFormatted = formatTime(end);

    var container = document.getElementById('currentSlots');
    var block = document.createElement('div');
    block.className = 'slot-block';
    block.innerHTML =
        '<div class="slot-block-info">' +
            '<strong>' + day + '</strong>' +
            '<span>' + startFormatted + ' - ' + endFormatted + '</span>' +
            '<span class="slot-meta">' + duration + ' min slots &middot; ' + escapeHtml(location) + '</span>' +
        '</div>' +
        '<div class="slot-block-details">' +
            '<span class="slot-count">' + slotCount + ' slots</span>' +
            '<span class="slot-filled">0 filled</span>' +
        '</div>' +
        '<button class="btn btn-small btn-danger" onclick="removeTutorialBlock(this)">Remove</button>';

    container.appendChild(block);
    alert('Added ' + slotCount + ' tutorial slots on ' + day + ' from ' + startFormatted + ' to ' + endFormatted + '.');
}

function removeTutorialBlock(btn) {
    var block = btn.closest('.slot-block');
    var dayName = block.querySelector('strong').textContent;
    var timeRange = block.querySelector('.slot-block-info span').textContent;

    if (confirm('Remove tutorial block: ' + dayName + ' ' + timeRange + '?')) {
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
    var body = document.getElementById('emailBody').value.trim();

    if (!section) { alert('Please select a section.'); return; }
    if (!subject) { alert('Please enter a subject.'); return; }
    if (!body) { alert('Please enter a message.'); return; }

    closePreview();

    var count;
    if (section === 'all') {
        count = 0;
        Object.keys(STUDENTS).forEach(function (k) { count += STUDENTS[k].length; });
    } else {
        count = (STUDENTS[section] || []).length;
    }

    if (confirm('Send email "' + subject + '" to ' + count + ' student(s)?')) {
        alert('Email sent successfully to ' + count + ' student(s)!');
        document.getElementById('emailSubject').value = '';
        document.getElementById('emailBody').value = '';
    }
}

/* ----- Util ----- */
function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}
