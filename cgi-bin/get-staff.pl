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

my @staff;
open(my $fh, '<', "$Bin/data/staff.txt") or do {
    print encode_json({ staff => [] }); exit;
};
while (<$fh>) {
    chomp; next if /^#/ || /^\s*$/;
    my @f = split(/;/, $_, -1);
    push @staff, {
        firstname => $f[0], lastname => $f[1],
        role      => $f[2], sunet    => $f[3],
        domain    => $f[4] || 'stanford.edu',
    };
}
close($fh);

print encode_json({ staff => \@staff });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
