#!/usr/bin/perl
use strict;
use warnings;
use CGI qw(:standard);
use JSON::PP qw(encode_json);
use FindBin qw($Bin);

if ($ENV{REQUEST_METHOD} && $ENV{REQUEST_METHOD} eq 'OPTIONS') {
    print_cors_preflight(); exit;
}

print "Content-type: application/json\n";
print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
print "Access-Control-Allow-Credentials: true\n\n";

# Staff-only endpoint
my $requester = $ENV{WEBAUTH_USER} // '';
my $is_staff = 0;
open(my $sfh, '<', "$Bin/data/staff.txt") or goto NOT_STAFF;
while (<$sfh>) {
    chomp; next if /^#/ || /^\s*$/;
    my @f = split(/;/, $_, -1);
    $is_staff = 1 if $f[3] eq $requester;
}
close($sfh);
NOT_STAFF:
unless ($is_staff) {
    print encode_json({ success => JSON::PP::false, error => 'Unauthorized' }); exit;
}

my $q       = CGI->new;
my $section = $q->param('section') // '';

my @students;
open(my $fh, '<', "$Bin/data/students.txt") or do {
    print encode_json({ students => [] }); exit;
};
while (<$fh>) {
    chomp; next if /^#/ || /^\s*$/;
    my @f = split(/;/, $_, -1);
    next if $section && $f[20] ne $section;
    push @students, {
        sunet     => $f[0],  firstname => $f[1],
        lastname  => $f[2],  preferred => $f[3],
        email     => $f[9],  section   => $f[20],
    };
}
close($fh);

print encode_json({ students => \@students });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
