package user

import (
	"regexp"
	"strconv"
)

var cpfDigitsOnly = regexp.MustCompile(`^\d{11}$`)

func ValidateCPF(cpf string) bool {
	if !cpfDigitsOnly.MatchString(cpf) {
		return false
	}

	// Reject known invalid sequences (all same digit)
	allSame := true
	for i := 1; i < 11; i++ {
		if cpf[i] != cpf[0] {
			allSame = false
			break
		}
	}
	if allSame {
		return false
	}

	// First check digit
	sum := 0
	for i := 0; i < 9; i++ {
		d, _ := strconv.Atoi(string(cpf[i]))
		sum += d * (10 - i)
	}
	rest := (sum * 10) % 11
	if rest == 10 {
		rest = 0
	}
	d10, _ := strconv.Atoi(string(cpf[9]))
	if rest != d10 {
		return false
	}

	// Second check digit
	sum = 0
	for i := 0; i < 10; i++ {
		d, _ := strconv.Atoi(string(cpf[i]))
		sum += d * (11 - i)
	}
	rest = (sum * 10) % 11
	if rest == 10 {
		rest = 0
	}
	d11, _ := strconv.Atoi(string(cpf[10]))
	return rest == d11
}
