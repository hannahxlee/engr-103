#!/usr/bin/perl
use strict;
use warnings;
use JSON::PP qw(encode_json);
use FindBin qw($Bin);

if ($ENV{REQUEST_METHOD} && $ENV{REQUEST_METHOD} eq 'OPTIONS') {
    print_cors_preflight(); exit;
}

print "Content-type: application/json\n";
print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
print "Access-Control-Allow-Credentials: true\n\n";

my $sunet       = $ENV{WEBAUTH_USER}              // '';
my $displayName = $ENV{WEBAUTH_LDAP_DISPLAYNAME}  // '';
my ($firstName) = split(' ', $displayName);

my %student;
if ($sunet) {
    open(my $fh, '<', "$Bin/data/students.txt") or goto SKIP_STUDENT;
    while (<$fh>) {
        chomp; next if /^#/ || /^\s*$/;
        my @f = split(/;/, $_, -1);
        if ($f[0] eq $sunet) {
            @student{qw(sunet firstname lastname preferred grug field year adviser phone email
                        language pronouns favcourse favteacher interest1 interest2 interest3
                        interest4 interest5 gain section photo)} = @f;
            last;
        }
    }
    close($fh);
}
SKIP_STUDENT:

my ($isStaff, $staffRole) = (JSON::PP::false, '');
if ($sunet) {
    open(my $fh, '<', "$Bin/data/staff.txt") or goto SKIP_STAFF;
    while (<$fh>) {
        chomp; next if /^#/ || /^\s*$/;
        my @f = split(/;/, $_, -1);
        if ($f[3] eq $sunet) { $isStaff = JSON::PP::true; $staffRole = $f[2]; last; }
    }
    close($fh);
}
SKIP_STAFF:

my %resp = (
    sunet          => $sunet,
    displayName    => $displayName,
    firstName      => $firstName // '',
    isStaff        => $isStaff,
    staffRole      => $staffRole,
    hasStudentInfo => (%student ? JSON::PP::true : JSON::PP::false),
);
$resp{studentInfo} = \%student if %student;

print encode_json(\%resp);

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
