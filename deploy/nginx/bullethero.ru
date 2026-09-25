# Host vhost, /etc/nginx/sites-available/bullethero.ru.
#
# Both .ru names only redirect to the .space apex, over http and https alike,
# in a single hop. Same certificate arrangement as bullethero.space: issued with
# `certbot certonly`, wired in by hand, never edited by certbot.

server {
	listen 80;
	listen [::]:80;
	server_name bullethero.ru www.bullethero.ru;
	return 301 https://bullethero.space$request_uri;
}

server {
	listen 443 ssl;
	listen [::]:443 ssl;
	http2 on;
	server_name bullethero.ru www.bullethero.ru;

	ssl_certificate /etc/letsencrypt/live/bullethero.ru/fullchain.pem;
	ssl_certificate_key /etc/letsencrypt/live/bullethero.ru/privkey.pem;
	include /etc/letsencrypt/options-ssl-nginx.conf;
	ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

	return 301 https://bullethero.space$request_uri;
}
