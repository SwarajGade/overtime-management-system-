package com.otms.sanghi.security;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.otms.sanghi.user.repository.UserRepository;
import com.otms.sanghi.role.repository.RoleRepository;
import com.otms.sanghi.permission.repository.PermissionRepository;
import com.otms.sanghi.role.entity.Role;
import com.otms.sanghi.permission.entity.Permission;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService
        implements UserDetailsService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;

    @Override
    @Transactional(readOnly = true)
    public OtmsPrincipal loadUserByUsername(String username)
            throws UsernameNotFoundException {

        String normalizedUsername = username
                .trim()
                .toLowerCase(Locale.ROOT);

        var user = userRepository
                .findWithRolesByUsername(normalizedUsername)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid credentials"
                        )
                );

        boolean superAdmin = user.getRoles().stream().anyMatch(r -> r.isActive() && "SUPER_ADMIN".equals(r.getCode()));
        var inherited = superAdmin
                ? java.util.stream.Stream.concat(
                        roleRepository.findAllByActiveTrueOrderByNameAsc().stream().map(Role::getCode).map(code -> "ROLE_" + code),
                        permissionRepository.findAll().stream().filter(Permission::isActive).map(Permission::getCode))
                        .toList()
                : java.util.List.<String>of();
        return new OtmsPrincipal(user, inherited);
    }
}
