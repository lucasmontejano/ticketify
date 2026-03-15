package handler

import (
	"context"
	"net"
	"os"
	"regexp"
	"strings"
	"time"
)

// emailRegex validates basic email format (RFC 5322 simplified)
var emailRegex = regexp.MustCompile(`^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$`)

// disposableDomains is a blocklist of known disposable/temporary email providers
var disposableDomains = map[string]bool{
	// Major disposable email services
	"guerrillamail.com": true, "guerrillamail.de": true, "guerrillamail.net": true,
	"guerrillamail.org": true, "guerrillamailblock.com": true, "grr.la": true,
	"mailinator.com": true, "mailinator2.com": true, "mailinater.com": true,
	"mailinator.net": true, "mailinator.org": true,
	"tempmail.com": true, "temp-mail.org": true, "temp-mail.io": true,
	"tempmail.net": true, "tempmail.de": true, "tempmail.email": true,
	"yopmail.com": true, "yopmail.fr": true, "yopmail.net": true,
	"throwaway.email": true, "throwaway.com": true,
	"sharklasers.com": true,
	"gishpuppy.com": true, "harakirimail.com": true,
	"mailnesia.com": true, "maildrop.cc": true, "dispostable.com": true,
	"10minutemail.com": true, "10minutemail.net": true, "10minutemail.org": true,
	"10minute.email": true, "10minutesemail.net": true,
	"trashmail.com": true, "trashmail.me": true, "trashmail.net": true,
	"trashmail.org": true, "trashmails.com": true,
	"mailnull.com": true, "mailscrap.com": true,
	"fakeinbox.com": true, "fakemail.net": true, "fakemail.fr": true,
	"disposableemailaddresses.emailmiser.com": true,
	"mintemail.com": true, "tempinbox.com": true,
	"emailondeck.com": true, "33mail.com": true,
	"discard.email": true, "discardmail.com": true, "discardmail.de": true,
	"spamgourmet.com": true, "spamgourmet.net": true, "spamgourmet.org": true,
	"mytemp.email": true, "mohmal.com": true, "mohmal.im": true,
	"burnermail.io": true, "tempail.com": true,
	"tempr.email": true, "tempmailaddress.com": true,
	"mailtemp.info": true, "mailcatch.com": true,
	"nada.email": true, "nada.ltd": true,
	"emailfake.com": true, "crazymailing.com": true,
	"armyspy.com": true, "cuvox.de": true, "dayrep.com": true,
	"einrot.com": true, "fleckens.hu": true, "gustr.com": true,
	"jourrapide.com": true, "rhyta.com": true, "superrito.com": true,
	"teleworm.us": true,
	"getairmail.com": true, "filzmail.com": true,
	"inboxalias.com": true, "jetable.org": true,
	"mailexpire.com": true, "mailforspam.com": true,
	"safetymail.info": true, "spam4.me": true,
	"trashymail.com": true, "trashymail.net": true,
	"wegwerfemail.de": true, "wemel.top": true,
	"ymail.com": true,
	"mailsac.com": true, "dropmail.me": true,
	"meltmail.com": true, "spambox.us": true,
	"tempsky.com": true,
	"receiveee.com": true, "tmail.ws": true,
	"tmpmail.net": true, "tmpmail.org": true,
	"binkmail.com": true, "bobmail.info": true,
	"chammy.info": true, "devnullmail.com": true,
	"fiifke.de": true, "emailisvalid.com": true,
	"mailhazard.com": true, "mailhazard.us": true,
	"mailhz.me": true, "mailimate.com": true,
	"anonymbox.com": true, "courrieltemporaire.com": true,
	"incognitomail.org": true, "incognitomail.com": true,
	"mailbidon.com": true, "mail-temporaire.fr": true,
	"nomail.xl.cx": true, "nospam.ze.tc": true,
	"objectmail.com": true, "proxymail.eu": true,
	"rcpt.at": true, "reallymymail.com": true,
	"recode.me": true, "soodonims.com": true,
	"spamfree24.org": true, "spaml.de": true,
	"uggsrock.com": true, "vomoto.com": true,
	"wegwerfmail.de": true, "wegwerfmail.net": true,
	"wh4f.org": true, "xagloo.com": true,
	"yep.it": true, "zehnminuten.de": true,
	"zehnminutenmail.de": true,
}

// ValidateEmailDomain checks that the email domain has valid MX records and is not disposable.
// Returns an error message in pt-BR if validation fails, or empty string if valid.
func ValidateEmailDomain(email string) string {
	if !emailRegex.MatchString(email) {
		return "Formato de email inválido."
	}

	parts := strings.SplitN(email, "@", 2)
	if len(parts) != 2 {
		return "Formato de email inválido."
	}
	domain := strings.ToLower(parts[1])

	// Check disposable email domains
	if disposableDomains[domain] {
		return "Emails temporários não são permitidos. Use um email permanente."
	}

	// Check subdomains of known disposable services
	for blocked := range disposableDomains {
		if strings.HasSuffix(domain, "."+blocked) {
			return "Emails temporários não são permitidos. Use um email permanente."
		}
	}

	// Skip MX validation in test mode (gin.TestMode sets GIN_MODE=test)
	if os.Getenv("GIN_MODE") == "test" {
		return ""
	}

	// MX record lookup with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	resolver := &net.Resolver{}
	mxRecords, mxErr := resolver.LookupMX(ctx, domain)

	if mxErr != nil || len(mxRecords) == 0 {
		// Fallback: try A record (some domains receive mail without MX)
		fallbackCtx, fallbackCancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer fallbackCancel()

		addrs, addrErr := resolver.LookupHost(fallbackCtx, domain)
		if addrErr != nil || len(addrs) == 0 {
			return "O domínio do email não existe ou não pode receber emails."
		}
	}

	return ""
}
