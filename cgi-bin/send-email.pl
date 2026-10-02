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

# Staff-only
my $requester = $ENV{WEBAUTH_USER} // '';
my $is_staff  = 0;
my $sender_name = $requester;
if (open(my $sfh, '<', "$Bin/data/staff.txt")) {
    while (<$sfh>) {
        chomp; next if /^#/ || /^\s*$/;
        my @f = split(/;/, $_, -1);
        if ($f[3] eq $requester) { $is_staff = 1; $sender_name = "$f[0] $f[1]"; }
    }
    close($sfh);
}
unless ($is_staff) {
    print encode_json({ success => JSON::PP::false, error => 'Unauthorized' }); exit;
}

my $q       = CGI->new;
my $section = $q->param('section') // '';
my $subject = $q->param('subject') // '';
my $body    = $q->param('body')    // '';
my $copy_me = $q->param('copyMe')  // '';

$subject =~ s/[\r\n]/ /g;
unless ($subject && $body) {
    print encode_json({ success => JSON::PP::false, error => 'Subject and body are required' }); exit;
}

# Collect recipient emails from students.txt
my @recipients;
open(my $fh, '<', "$Bin/data/students.txt") or do {
    print encode_json({ success => JSON::PP::false, error => 'Cannot read student data' }); exit;
};
while (<$fh>) {
    chomp; next if /^#/ || /^\s*$/;
    my @f = split(/;/, $_, -1);
    next if $section && $section ne 'all' && $f[20] ne $section;
    push @recipients, $f[9] if $f[9];   # email field
}
close($fh);
push @recipients, "$requester\@stanford.edu" if $copy_me;

unless (@recipients) {
    print encode_json({ success => JSON::PP::false, error => 'No recipients found' }); exit;
}

my $from = "$sender_name <$requester\@stanford.edu>";
my $to   = join(', ', @recipients);

open(my $mail, '|-', '/usr/sbin/sendmail', '-t') or do {
    print encode_json({ success => JSON::PP::false, error => 'Mail system unavailable' }); exit;
};
print $mail "To: $to\n";
print $mail "From: $from\n";
print $mail "Subject: $subject\n";
print $mail "Content-type: text/plain; charset=utf-8\n\n";
print $mail "$body\n";
close($mail);

print encode_json({ success => JSON::PP::true, sent => scalar(@recipients) });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
