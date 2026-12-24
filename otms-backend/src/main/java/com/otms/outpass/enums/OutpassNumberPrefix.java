package com.otms.outpass.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum OutpassNumberPrefix {

    OP("outpass_number_seq"),

    GP("gold_pass_number_seq");

    private final String sequenceName;
}