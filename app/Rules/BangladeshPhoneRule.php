<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class BangladeshPhoneRule implements ValidationRule
{
    public function __construct(
        protected bool $banglaMessage = false
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $cleaned = preg_replace('/[\s\-()]+/', '', (string) $value);

        if (!preg_match('/^(?:\+?88)?01[3-9]\d{8}$/', $cleaned)) {
            if ($this->banglaMessage) {
                $fail('সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX, 8801XXXXXXXXX বা +8801XXXXXXXXX)।');
            } else {
                $fail('Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01612152443, 8801612152443, or +8801612152443).');
            }
        }
    }
}
