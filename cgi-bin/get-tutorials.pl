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

my $current_user = $ENV{WEBAUTH_USER} // '';

# Cache staff names
my %staff_name;
if (open(my $sfh, '<', "$Bin/data/staff.txt")) {
    while (<$sfh>) {
        chomp; next if /^#/ || /^\s*$/;
        my @f = split(/;/, $_, -1);
        $staff_name{$f[3]} = "$f[0] $f[1]";
    }
    close($sfh);
}

my @tutorials;
open(my $fh, '<', "$Bin/data/tutorials.txt") or do {
    print encode_json({ tutorials => [] }); exit;
};
while (<$fh>) {
    chomp; next if /^#/ || /^\s*$/;
    my @f = split(/;/, $_, -1);
    my ($id, $week, $date, $time, $tutor, $student, $location) = @f;
    $student //= '';
    push @tutorials, {
        id           => $id,
        week         => int($week),
        date         => $date,
        time         => $time,
        tutorSunet   => $tutor,
        tutorName    => $staff_name{$tutor} || $tutor,
        studentSunet => $student,
        location     => $location || '',
        isAvailable  => ($student eq '' ? JSON::PP::true : JSON::PP::false),
        isYours      => ($student eq $current_user && $current_user ne '' ? JSON::PP::true : JSON::PP::false),
    };
}
close($fh);

print encode_json({ tutorials => \@tutorials });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
