#!/usr/bin/perl
use strict;
use warnings;
use CGI qw(:standard);
use JSON::PP qw(encode_json decode_json);
use FindBin qw($Bin);
use Fcntl qw(:flock);
use POSIX qw(strftime);

if ($ENV{REQUEST_METHOD} && $ENV{REQUEST_METHOD} eq 'OPTIONS') {
    print_cors_preflight(); exit;
}

print "Content-type: application/json\n";
print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
print "Access-Control-Allow-Credentials: true\n\n";

# Staff-only
my $requester = $ENV{WEBAUTH_USER} // '';
my $is_staff  = 0;
if (open(my $sfh, '<', "$Bin/data/staff.txt")) {
    while (<$sfh>) {
        chomp; next if /^#/ || /^\s*$/;
        my @f = split(/;/, $_, -1);
        $is_staff = 1 if $f[3] eq $requester;
    }
    close($sfh);
}
unless ($is_staff) {
    print encode_json({ success => JSON::PP::false, error => 'Unauthorized' }); exit;
}

my $q      = CGI->new;
my $action = $q->param('action') // '';

if ($action eq 'remove') {
    # Remove all slots for a given tutor/day/date block
    my $block_id = $q->param('blockId') // '';
    remove_block($block_id);
} else {
    # Add a new block of slots
    my $week     = $q->param('week')     // '';
    my $date     = $q->param('date')     // '';   # YYYY-MM-DD
    my $start    = $q->param('start')    // '';   # HH:MM
    my $end      = $q->param('end')      // '';   # HH:MM
    my $duration = $q->param('duration') || 30;
    my $location = $q->param('location') // '';
    $location =~ s/;/,/g; $location =~ s/[\r\n]/ /g;

    unless ($week && $date && $start && $end) {
        print encode_json({ success => JSON::PP::false, error => 'Missing required fields' }); exit;
    }

    my ($sh, $sm) = split(/:/, $start);
    my ($eh, $em) = split(/:/, $end);
    my $start_min = $sh * 60 + $sm;
    my $end_min   = $eh * 60 + $em;
    my $dur       = int($duration);
    my $slots     = int(($end_min - $start_min) / $dur);
    unless ($slots >= 1) {
        print encode_json({ success => JSON::PP::false, error => 'No slots fit in this range' }); exit;
    }

    my $tut_file  = "$Bin/data/tutorials.txt";
    my $max_id    = 0;
    my @existing_lines;

    if (open(my $fh, '<', $tut_file)) {
        flock($fh, LOCK_SH);
        while (<$fh>) {
            push @existing_lines, $_;
            next if /^#/ || /^\s*$/;
            chomp; my @f = split(/;/, $_, -1);
            $max_id = $f[0] if $f[0] > $max_id;
        }
        flock($fh, LOCK_UN); close($fh);
    }

    open(my $wfh, '>>', $tut_file) or do {
        print encode_json({ success => JSON::PP::false, error => 'Cannot update tutorials' }); exit;
    };
    flock($wfh, LOCK_EX);
    for my $i (0 .. $slots - 1) {
        my $cur_min = $start_min + $i * $dur;
        my $time    = sprintf('%02d:%02d', int($cur_min / 60), $cur_min % 60);
        $max_id++;
        print $wfh join(';', $max_id, $week, $date, $time, $requester, '', $location) . "\n";
    }
    flock($wfh, LOCK_UN); close($wfh);

    print encode_json({ success => JSON::PP::true, added => $slots });
}

sub remove_block {
    my $block_id = shift;
    # block_id = "tutor_sunet:date" — removes all empty slots for that combo
    my ($tutor, $date) = split(/:/, $block_id, 2);
    my $tut_file = "$Bin/data/tutorials.txt";
    my @lines;
    open(my $fh, '<', $tut_file) or return;
    flock($fh, LOCK_SH);
    while (<$fh>) {
        if (!/^#/ && !/^\s*$/) {
            chomp(my $l = $_);
            my @f = split(/;/, $l, -1);
            # Only remove empty (not yet signed up) slots
            next if $f[4] eq $tutor && $f[2] eq $date && ($f[5] // '') eq '';
            $_ = $l . "\n";
        }
        push @lines, $_;
    }
    flock($fh, LOCK_UN); close($fh);

    open(my $wfh, '>', $tut_file) or return;
    flock($wfh, LOCK_EX);
    print $wfh $_ for @lines;
    flock($wfh, LOCK_UN); close($wfh);

    print encode_json({ success => JSON::PP::true });
}

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
