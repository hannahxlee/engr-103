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

my $q = CGI->new;

my @field_names = qw(firstname lastname preferred grug field year adviser phone email
                     language pronouns favcourse favteacher interest1 interest2 interest3
                     interest4 interest5 gain section);
my %data;
for my $f (@field_names) {
    $data{$f} = $q->param($f) // '';
    $data{$f} =~ s/;/,/g;
    $data{$f} =~ s/[\r\n]/ /g;
}

my @required = qw(firstname lastname grug field year adviser phone email language
                  interest1 interest2 interest3 interest4 interest5 gain section);
for my $f (@required) {
    unless ($data{$f}) {
        print encode_json({ success => JSON::PP::false, error => "Missing required field: $f" }); exit;
    }
}

# Handle photo upload
my $photo_filename = '';
my $photo_upload = $q->upload('photo');
if ($photo_upload) {
    my $photo_dir = "$Bin/../WWW/images/students";
    mkdir $photo_dir unless -d $photo_dir;
    my $orig = $q->param('photo') // '';
    my ($ext) = $orig =~ /\.([^.]+)$/;
    $ext = lc($ext // 'jpg');
    $ext = 'jpg' unless $ext =~ /^(jpg|jpeg|png|gif|webp)$/;
    $photo_filename = "$sunet.$ext";
    if (open(my $out, '>', "$photo_dir/$photo_filename")) {
        binmode $out;
        my $buf;
        while (read($photo_upload, $buf, 8192)) { print $out $buf; }
        close $out;
    } else {
        $photo_filename = '';
    }
}

my $record = join(';', $sunet, map { $data{$_} } @field_names) . ";$photo_filename\n";
my $data_file = "$Bin/data/students.txt";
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

print encode_json({ success => JSON::PP::true, message => 'Student info saved successfully' });

sub print_cors_preflight {
    print "Status: 200 OK\n";
    print "Access-Control-Allow-Origin: https://web.stanford.edu\n";
    print "Access-Control-Allow-Credentials: true\n";
    print "Access-Control-Allow-Methods: GET, POST, OPTIONS\n";
    print "Access-Control-Allow-Headers: Content-Type\n";
    print "Content-type: text/plain\n\n";
}
