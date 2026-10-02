#!/usr/bin/perl
use strict;
use warnings;
use CGI qw(:standard);
use JSON::PP qw(encode_json);
use FindBin qw($Bin);
use Fcntl qw(:flock);
use POSIX qw(mktime);

if ($ENV{REQUEST_METHOD} && $ENV{REQUEST_METHOD} eq 'OPTIONS') {
    print_cors_preflight(); exit;
}

print "Content-type: application/json\n";
print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
print "Access-Control-Allow-Credentials: true\n\n";

my $sunet = $ENV{WEBAUTH_USER} // '';
unless ($sunet) {
    print encode_json({ success => JSON::PP::false, error => 'Not authenticated' }); exit;
}

my $q   = CGI->new;
my $id  = $q->param('id') // '';
unless ($id =~ /^\d+$/) {
    print encode_json({ success => JSON::PP::false, error => 'Invalid tutorial ID' }); exit;
}

# Verify student has info on file
my $has_info = 0;
if (open(my $fh, '<', "$Bin/data/students.txt")) {
    while (<$fh>) {
        chomp; next if /^#/ || /^\s*$/;
        my ($fs) = split(/;/, $_, 2);
        $has_info = 1 if $fs eq $sunet;
    }
    close($fh);
}
unless ($has_info) {
    print encode_json({ success => JSON::PP::false, error => 'no_info_form' }); exit;
}

my $tut_file = "$Bin/data/tutorials.txt";
my ($found, $already_up, $taken, $too_late, $insuf_notice) = (0) x 5;

# Read with shared lock for validation
open(my $rfh, '<', $tut_file) or do {
    print encode_json({ success => JSON::PP::false, error => 'No tutorial slots available' }); exit;
};
flock($rfh, LOCK_SH);
my @lines = <$rfh>;
flock($rfh, LOCK_UN);
close($rfh);

for my $line (@lines) {
    next if $line =~ /^#/ || $line =~ /^\s*$/;
    chomp(my $l = $line);
    my @f = split(/;/, $l, -1);
    $already_up = 1 if ($f[5] // '') eq $sunet;
    if ($f[0] eq $id) {
        $found = 1;
        if (($f[5] // '') ne '') {
            $taken = 1;
        } else {
            my ($yr, $mo, $dy) = split(/-/, $f[2]);
            my ($hr, $mi)      = split(/:/, $f[3]);
            my $tut_t = mktime(0, $mi, $hr, $dy, $mo - 1, $yr - 1900);
            my $now   = time();
            if    ($tut_t < $now)             { $too_late    = 1; }
            elsif ($tut_t - $now < 86400)     { $insuf_notice = 1; }
        }
    }
}

return_error('Tutorial not found')      unless $found;
return_error('already_signed_up')       if $already_up;
return_error('slot_taken')              if $taken;
return_error('too_late')                if $too_late;
return_error('insufficient_notice')     if $insuf_notice;

# Write update with exclusive lock
open(my $wfh, '>', $tut_file) or do {
    print encode_json({ success => JSON::PP::false, error => 'Cannot update tutorials' }); exit;
};
flock($wfh, LOCK_EX);
for my $line (@lines) {
    if ($line !~ /^#/ && $line !~ /^\s*$/) {
        chomp(my $l = $line);
        my @f = split(/;/, $l, -1);
        if ($f[0] eq $id) { $f[5] = $sunet; $line = join(';', @f) . "\n"; }
    }
    print $wfh $line;
}
flock($wfh, LOCK_UN);
close($wfh);

print encode_json({ success => JSON::PP::true, message => 'Signed up successfully' });

sub return_error {
    print encode_json({ success => JSON::PP::false, error => $_[0] }); exit;
}
sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
