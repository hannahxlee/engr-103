#!/usr/bin/perl
use strict;
use warnings;
use CGI qw(:standard);
use JSON::PP qw(encode_json);
use FindBin qw($Bin);
use Fcntl qw(:flock);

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

my $q     = CGI->new;
my $title = $q->param('speechtitle') // '';
$title =~ s/;/,/g; $title =~ s/[\r\n]/ /g;
unless ($title) {
    print encode_json({ success => JSON::PP::false, error => 'Speech title is required' }); exit;
}

my @guests;
for my $i (1..9) {
    my $g = $q->param("guest$i") // '';
    $g =~ s/;/,/g; $g =~ s/[\r\n]/ /g;
    push @guests, $g;
}
unless ($guests[0] && $guests[1]) {
    print encode_json({ success => JSON::PP::false, error => 'At least 2 guests are required' }); exit;
}

my $record    = join(';', $sunet, $title, @guests) . "\n";
my $data_file = "$Bin/data/final-info.txt";
my (@lines, $found);

if (open(my $fh, '<', $data_file)) {
    flock($fh, LOCK_SH);
    while (<$fh>) {
        if (/^#/ || /^\s*$/) { push @lines, $_; next; }
        my ($fs) = split(/;/, $_, 2);
        if ($fs eq $sunet) { push @lines, $record; $found = 1; }
        else               { push @lines, $_; }
    }
    flock($fh, LOCK_UN); close($fh);
}
push @lines, $record unless $found;

open(my $wfh, '>', $data_file) or do {
    print encode_json({ success => JSON::PP::false, error => 'Cannot save data' }); exit;
};
flock($wfh, LOCK_EX);
print $wfh $_ for @lines;
flock($wfh, LOCK_UN);
close($wfh);

print encode_json({ success => JSON::PP::true, message => 'Final info saved successfully' });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
