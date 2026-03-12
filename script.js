/* =========================================
   ENGR 103: Public Speaking — Site Script
   ========================================= */

document.addEventListener('DOMContentLoaded', function () {
    initNavigation();
    initForms();
    handleHashNavigation();
});

/* ----- Navigation ----- */
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const navToggle = document.getElementById('navToggle');
    const navList = document.getElementById('navList');

    navLinks.forEach(function (link) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            var section = this.getAttribute('data-section');
            showSection(section);
            // Close mobile nav
            navList.classList.remove('open');
            // Update hash without scrolling
            history.pushState(null, '', '#' + section);
        });
    });

    navToggle.addEventListener('click', function () {
        navList.classList.toggle('open');
    });

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashNavigation);
}

function handleHashNavigation() {
    var hash = location.hash.substring(1);
    var validSections = ['home', 'student-info', 'staff', 'speeches', 'handouts', 'tutorials', 'final-info'];
    if (validSections.indexOf(hash) !== -1) {
        showSection(hash);
    } else if (!hash) {
        showSection('home');
    }
}

function showSection(sectionId) {
    // Hide all sections
    var sections = document.querySelectorAll('.section');
    sections.forEach(function (s) { s.classList.remove('active'); });

    // Show target section
    var target = document.getElementById(sectionId);
    if (target) {
        target.classList.add('active');
    }

    // Update nav links
    var links = document.querySelectorAll('.nav-link');
    links.forEach(function (link) {
        link.classList.remove('active');
        if (link.getAttribute('data-section') === sectionId) {
            link.classList.add('active');
        }
    });

    // Scroll to top of main content
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ----- Form Step Navigation ----- */
function initForms() {
    var form2 = document.getElementById('infoForm2');
    if (form2) {
        form2.addEventListener('submit', function (e) {
            e.preventDefault();
            if (validateStep2()) {
                alert('Your student information has been successfully submitted!');
            }
        });
    }

    var finalForm = document.getElementById('finalInfoForm');
    if (finalForm) {
        finalForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var title = document.getElementById('speechtitle').value.trim();
            if (!title) {
                alert('Error: You must enter your speech title!');
                return;
            }
            var guest1 = document.getElementById('guest1').value.trim();
            var guest2 = document.getElementById('guest2').value.trim();
            if (!guest1 || !guest2) {
                alert('Error: You must invite at least 2 guests.');
                return;
            }
            alert('Your final presentation info has been submitted successfully!');
        });
    }
}

function goToStep2() {
    // Validate step 1
    var firstname = document.getElementById('firstname').value.trim();
    var lastname = document.getElementById('lastname').value.trim();
    var field = document.getElementById('field').value.trim();
    var year = document.getElementById('year').value.trim();
    var adviser = document.getElementById('adviser').value.trim();
    var phone = document.getElementById('phone').value.trim();
    var email = document.getElementById('email').value.trim();
    var language = document.getElementById('language').value.trim();
    var gradChecked = document.querySelector('input[name="grug"]:checked');

    if (!firstname) { alert('Error: You must enter your first name.'); return; }
    if (!lastname) { alert('Error: You must enter your last name.'); return; }
    if (!gradChecked) { alert('Error: You must specify if you are a graduate or undergraduate student.'); return; }
    if (!field) { alert('Error: You must enter your field of study.'); return; }
    if (!year) { alert('Error: You must enter your year in program.'); return; }
    if (!adviser) { alert('Error: You must enter your adviser\'s name.'); return; }
    if (!phone) { alert('Error: You must enter your phone number.'); return; }
    if (!email) { alert('Error: You must enter your email address.'); return; }
    if (email.indexOf('@') === -1 || email.indexOf('.') === -1) { alert('Invalid email format!'); return; }
    if (!language) { alert('Error: You must enter your primary language.'); return; }

    // Show step 2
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
        if (!interests[i].value.trim()) {
            alert('Error: You must enter all five interests.');
            return false;
        }
    }
    var gain = document.getElementById('gain').value.trim();
    if (!gain) { alert('Error: You must enter what you hope to gain from this course.'); return false; }
    var section = document.getElementById('section').value;
    if (!section) { alert('Error: You must select a section to enroll in!'); return false; }
    return true;
}

/* ----- Tutorial Sign-Up ----- */
function signupTutorial(date, time, tutor) {
    if (confirm('You are about to sign up for a tutorial with ' + tutor + ' at ' + time + ' on ' + date + '. Please confirm.')) {
        alert('Sign-up successful! You are now registered for a tutorial with ' + tutor + ' at ' + time + ' on ' + date + '.');
    }
}

/* ----- Speech Clips ----- */
function playClip(title, file, duration) {
    alert('Now Playing: "' + title + '"\nDuration: ' + duration + '\n\n(Audio playback would connect to the course media server.)');
}
