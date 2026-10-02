/* =========================================
   ENGR 103: Public Speaking — Site Script
   =========================================
   UPDATE CGI_BASE before each quarter deployment.
   The account name matches the class CGI user on cgi.stanford.edu.
   ========================================= */

var CGI_BASE = 'https://cgi.stanford.edu/~class-engr103-1072/cgi-bin';

var currentUser = null;

document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initForms();
    handleHashNavigation();
    loadUserInfo();
});

/* ----- API Helpers ----- */

function fetchJSON(url, options) {
    return fetch(url, Object.assign({ credentials: 'include' }, options || {}))
        .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        });
}

function loadUserInfo() {
    fetchJSON(CGI_BASE + '/whoami.pl')
        .then(function (data) {
            currentUser = data;
            if (data.hasStudentInfo && data.studentInfo) {
                prefillForms(data.studentInfo);
            }
            loadStaff();
            loadTutorials();
        })
        .catch(function () {
            loadStaff();
            loadTutorials();
        });
}

/* ----- Staff ----- */

function loadStaff() {
    fetchJSON(CGI_BASE + '/get-staff.pl')
        .then(function (data) { renderStaff(data.staff || []); })
        .catch(function () {
            setHtml('directorCards', '<p>Unable to load staff information.</p>');
            setHtml('tutorCards',    '<p>Unable to load staff information.</p>');
        });
}

function renderStaff(staff) {
    var directors = staff.filter(function (s) { return s.role === 'director' || s.role === 'cc'; });
    var tutors    = staff.filter(function (s) { return s.role === 'tutor'; });
    var interns   = staff.filter(function (s) { return s.role === 'intern'; });

    setHtml('directorCards', directors.length ? directors.map(staffCard).join('') : '<p>No directors listed.</p>');
    setHtml('tutorCards',    tutors.length    ? tutors.map(staffCard).join('')    : '<p>No tutors listed.</p>');

    var internSection = document.getElementById('internSection');
    if (internSection) {
        internSection.style.display = interns.length ? '' : 'none';
        setHtml('internCards', interns.map(staffCard).join(''));
    }
}

function staffCard(s) {
    var initials  = (s.firstname[0] + s.lastname[0]).toUpperCase();
    var domain    = s.domain || 'stanford.edu';
    var email     = s.sunet + '@' + domain;
    var roleLabel = { director: 'Course Director', cc: 'Course Coordinator', tutor: 'Speech Tutor', intern: 'Course Intern' }[s.role] || s.role;
    return '<div class="staff-card">' +
        '<div class="staff-avatar">' + initials + '</div>' +
        '<div class="staff-details">' +
            '<h4>' + esc(s.firstname + ' ' + s.lastname) + '</h4>' +
            '<p class="staff-role">' + esc(roleLabel) + '</p>' +
            '<a href="javascript:void(0)" onclick="mailTo(\'' + esc(s.sunet) + '\',\'' + esc(domain) + '\')" class="staff-email">' + esc(email) + '</a>' +
        '</div>' +
    '</div>';
}

function mailTo(sunet, domain) {
    window.location = 'mailto:' + sunet + '@' + domain;
}

/* ----- Tutorials ----- */

function loadTutorials() {
    fetchJSON(CGI_BASE + '/get-tutorials.pl')
        .then(function (data) { renderTutorials(data.tutorials || []); })
        .catch(function () {
            setHtml('tutorialBody', '<tr><td colspan="4">Unable to load tutorial slots.</td></tr>');
        });
}

function renderTutorials(tutorials) {
    var tbody = document.getElementById('tutorialBody');
    if (!tbody) return;

    if (!tutorials.length) {
        tbody.innerHTML = '<tr><td colspan="4">No tutorial slots have been posted yet.</td></tr>';
        return;
    }

    tbody.innerHTML = tutorials.map(function (t) {
        var dateStr = fmtDate(t.date);
        var timeStr = fmtTime(t.time);
        var action;
        if (t.isYours) {
            action = '<span class="badge-yours">Signed Up ✓</span>';
        } else if (!t.isAvailable) {
            action = '<span class="badge-taken">Taken</span>';
        } else {
            action = '<button class="btn btn-small btn-primary" onclick="signupTutorial(' +
                t.id + ',\'' + esc(dateStr) + '\',\'' + esc(timeStr) + '\',\'' + esc(t.tutorName) + '\')">' +
                'Sign Up</button>';
        }
        return '<tr>' +
            '<td data-label="Date">' + esc(dateStr) + ' (Wk ' + t.week + ')</td>' +
            '<td data-label="Time">' + esc(timeStr) + (t.location ? ' &middot; ' + esc(t.location) : '') + '</td>' +
            '<td data-label="Tutor">' + esc(t.tutorName) + '</td>' +
            '<td data-label="Action">' + action + '</td>' +
        '</tr>';
    }).join('');
}

function fmtDate(d) {
    var dt = new Date(d + 'T12:00:00');
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(t) {
    var p = t.split(':'), h = parseInt(p[0]), m = p[1];
    var ampm = h >= 12 ? 'PM' : 'AM';
    if (h > 12) h -= 12; if (h === 0) h = 12;
    return h + ':' + m + ' ' + ampm;
}

/* ----- Form Prefill ----- */

function prefillForms(info) {
    var map = {
        firstname: info.firstname, lastname: info.lastname, preferred: info.preferred,
        field: info.field, year: info.year, adviser: info.adviser, phone: info.phone,
        email: info.email, language: info.language, pronouns: info.pronouns,
        favcourse: info.favcourse, favteacher: info.favteacher
    };
    Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id);
        if (el && map[id]) el.value = map[id];
    });
    if (info.grug) {
        var radio = document.querySelector('input[name="grug"][value="' + info.grug + '"]');
        if (radio) radio.checked = true;
    }
}

/* ----- Navigation ----- */

function initNavigation() {
    var navLinks  = document.querySelectorAll('.nav-link');
    var navToggle = document.getElementById('navToggle');
    var navList   = document.getElementById('navList');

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
        navToggle.addEventListener('click', function () { navList.classList.toggle('open'); });
    }

    window.addEventListener('hashchange', handleHashNavigation);
}

function handleHashNavigation() {
    var hash  = location.hash.substring(1);
    var valid = ['home', 'student-info', 'staff', 'speeches', 'handouts', 'tutorials', 'final-info'];
    showSection(valid.indexOf(hash) !== -1 ? hash : 'home');
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(function (s) { s.classList.remove('active'); });
    var target = document.getElementById(sectionId);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-link').forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('data-section') === sectionId);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ----- Form Steps ----- */

function initForms() {
    var form2 = document.getElementById('infoForm2');
    if (form2) {
        form2.addEventListener('submit', function (e) {
            e.preventDefault();
            if (validateStep2()) submitStudentInfo();
        });
    }
    var finalForm = document.getElementById('finalInfoForm');
    if (finalForm) {
        finalForm.addEventListener('submit', function (e) {
            e.preventDefault();
            submitFinalInfo();
        });
    }
}

function goToStep2() {
    var checks = [
        [document.getElementById('firstname').value.trim(),  'You must enter your first name.'],
        [document.getElementById('lastname').value.trim(),   'You must enter your last name.'],
        [document.querySelector('input[name="grug"]:checked'), 'You must specify graduate or undergraduate.'],
        [document.getElementById('field').value.trim(),      'You must enter your field of study.'],
        [document.getElementById('year').value.trim(),       'You must enter your year in program.'],
        [document.getElementById('adviser').value.trim(),    'You must enter your adviser\'s name.'],
        [document.getElementById('phone').value.trim(),      'You must enter your phone number.'],
        [validEmail(document.getElementById('email').value), 'You must enter a valid email address.'],
        [document.getElementById('language').value.trim(),   'You must enter your primary language.'],
        [document.getElementById('favcourse').value.trim(),  'You must enter your favorite course.'],
        [document.getElementById('favteacher').value.trim(), 'You must enter who taught that course.'],
    ];
    for (var i = 0; i < checks.length; i++) {
        if (!checks[i][0]) { alert('Error: ' + checks[i][1]); return; }
    }
    document.getElementById('infoForm1').classList.remove('active');
    document.getElementById('infoForm2').classList.add('active');
    document.getElementById('step1-indicator').classList.remove('active');
    document.getElementById('step2-indicator').classList.add('active');
    window.scrollTo({ top: document.getElementById('student-info').offsetTop - 80, behavior: 'smooth' });
}

function goToStep1() {
    document.getElementById('infoForm2').classList.remove('active');
    document.getElementById('infoForm1').classList.add('active');
    document.getElementById('step2-indicator').classList.remove('active');
    document.getElementById('step1-indicator').classList.add('active');
}

function validateStep2() {
    var interests = document.querySelectorAll('[name^="interest"]');
    for (var i = 0; i < interests.length; i++) {
        if (!interests[i].value.trim()) { alert('Error: You must enter all five interests.'); return false; }
    }
    if (!document.getElementById('gain').value.trim()) {
        alert('Error: You must enter what you hope to gain from this course.'); return false;
    }
    if (!document.getElementById('section').value) {
        alert('Error: You must select a section.'); return false;
    }
    return true;
}

function submitStudentInfo() {
    var formData = new FormData(document.getElementById('infoForm2'));
    var copyFields = ['firstname', 'lastname', 'preferred', 'field', 'year', 'adviser',
                      'phone', 'email', 'language', 'pronouns', 'favcourse', 'favteacher'];
    copyFields.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) formData.set(id, el.value);
    });
    var gradEl = document.querySelector('input[name="grug"]:checked');
    if (gradEl) formData.set('grug', gradEl.value);

    fetchJSON(CGI_BASE + '/submit-student.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) {
                alert('Your student information has been successfully submitted!');
                if (currentUser) currentUser.hasStudentInfo = true;
            } else {
                alert('Error: ' + (data.error || 'Could not save your information.'));
            }
        })
        .catch(function () { alert('Error: Could not reach the server. Please try again.'); });
}

function submitFinalInfo() {
    var formData = new FormData(document.getElementById('finalInfoForm'));
    fetchJSON(CGI_BASE + '/submit-final.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) {
                alert('Your final presentation info has been submitted successfully!');
            } else {
                alert('Error: ' + (data.error || 'Could not save your information.'));
            }
        })
        .catch(function () { alert('Error: Could not reach the server. Please try again.'); });
}

/* ----- Tutorial Sign-Up ----- */

function signupTutorial(id, date, time, tutor) {
    if (!confirm('You are about to sign up for a tutorial with ' + tutor + ' at ' + time + ' on ' + date + '. Please confirm.')) return;

    var formData = new FormData();
    formData.append('id', id);

    fetchJSON(CGI_BASE + '/signup-tutorial.pl', { method: 'POST', body: formData })
        .then(function (data) {
            if (data.success) {
                alert('Sign-up successful! You are registered with ' + tutor + ' at ' + time + ' on ' + date + '.');
                loadTutorials();
            } else {
                var msgs = {
                    already_signed_up:   'You\'ve already signed up for a tutorial. Contact your tutor to cancel.',
                    slot_taken:          'Someone has already taken this slot. Please choose another.',
                    too_late:            'This tutorial time has already passed.',
                    insufficient_notice: 'This tutorial is within 24 hours. Please contact the tutor directly or choose another time.',
                    no_info_form:        null,
                };
                if (data.error === 'no_info_form') {
                    if (confirm('You must fill out your student info sheet first. Go there now?')) showSection('student-info');
                } else {
                    alert('Error: ' + (msgs[data.error] || data.error || 'Could not complete sign-up.'));
                }
            }
        })
        .catch(function () { alert('Error: Could not reach the server. Please try again.'); });
}

/* ----- Speech Clips ----- */

var SPEECH_LINKS = {
    'kingihaveadream.mp3':     'https://www.americanrhetoric.com/speeches/mlkihaveadream.htm',
    'jfkinaugural.mp3':        'https://www.americanrhetoric.com/speeches/jfkinaugural.htm',
    'fdrfirstinaugural.mp3':   'https://www.americanrhetoric.com/speeches/fdrfirstinaugural.htm',
    'fdrwarmessage.mp3':       'https://www.americanrhetoric.com/speeches/fdrpearlharbor.htm',
    'barbarajordan1976dnc.mp3':'https://www.americanrhetoric.com/speeches/barbarajordan1976dnc.html',
};

function playClip(title, file, duration) {
    var url = SPEECH_LINKS[file];
    if (url) { window.open(url, '_blank', 'noopener'); }
    else { alert('Speech: "' + title + '"\nDuration: ' + duration); }
}

/* ----- Utilities ----- */

function setHtml(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
}

function validEmail(v) {
    return v && v.indexOf('@') !== -1 && v.indexOf('.') !== -1;
}

function esc(str) {
    var d = document.createElement('div');
    d.appendChild(document.createTextNode(str || ''));
    return d.innerHTML;
}
