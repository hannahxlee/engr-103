#!/usr/bin/perl
use strict;
use warnings;
use CGI qw(:standard);
use JSON::PP qw(encode_json decode_json);
use FindBin qw($Bin);
use Fcntl qw(:flock);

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

my $q    = CGI->new;
my $body = $q->param('POSTDATA') || do { local $/; <STDIN> };
my $data;
eval { $data = decode_json($body); };
unless ($data && ref($data) eq 'ARRAY') {
    print encode_json({ success => JSON::PP::false, error => 'Invalid data' }); exit;
}

my @speeches = qw(narrative informative groupva pitch technical final);
my $data_file = "$Bin/data/grades.txt";
my (%existing, @header_lines);

if (open(my $fh, '<', $data_file)) {
    flock($fh, LOCK_SH);
    while (<$fh>) {
        if (/^#/ || /^\s*$/) { push @header_lines, $_; next; }
        chomp; my @f = split(/;/, $_, -1);
        $existing{$f[0]} = [@f[1..$#f]];
    }
    flock($fh, LOCK_UN); close($fh);
}

for my $entry (@$data) {
    my $s = $entry->{sunet} or next;
    $existing{$s} = [ map { $entry->{$_} // '' } @speeches ];
}

open(my $wfh, '>', $data_file) or do {
    print encode_json({ success => JSON::PP::false, error => 'Cannot save grades' }); exit;
};
flock($wfh, LOCK_EX);
print $wfh $_ for @header_lines;
for my $sunet (sort keys %existing) {
    print $wfh join(';', $sunet, @{$existing{$sunet}}) . "\n";
}
flock($wfh, LOCK_UN);
close($wfh);

print encode_json({ success => JSON::PP::true, message => 'Grades saved' });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
