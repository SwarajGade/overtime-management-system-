package com.otms.sanghi.security;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.stereotype.Service;

import com.otms.sanghi.user.repository.UserRepository;

import java.util.Locale;
import org.springframework.jdbc.core.JdbcTemplate;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService
        implements UserDetailsService {

    private final UserRepository userRepository;
<<<<<<< Updated upstream
=======
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final JdbcTemplate jdbc;
>>>>>>> Stashed changes

    @Override
    public OtmsPrincipal loadUserByUsername(String username)
            throws UsernameNotFoundException {

        String normalizedUsername = username
                .trim()
                .toLowerCase(Locale.ROOT);

        var user = userRepository
                .findByUsername(normalizedUsername)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Invalid credentials"
                        )
                );

<<<<<<< Updated upstream
        return new OtmsPrincipal(user);
=======
        boolean superAdmin = user.getRoles().stream().anyMatch(r -> r.isActive() && "SUPER_ADMIN".equals(r.getCode()));
        var inherited = superAdmin
                ? java.util.stream.Stream.concat(
                        roleRepository.findAllByActiveTrueOrderByNameAsc().stream().map(Role::getCode).map(code -> "ROLE_" + code),
                        permissionRepository.findAll().stream().filter(Permission::isActive).map(Permission::getCode))
                        .toList()
                : jdbc.queryForList("select p.code from user_permissions up join permissions p on p.id=up.permission_id where up.user_id=? and p.active", String.class, user.getId());
        return new OtmsPrincipal(user, inherited);
>>>>>>> Stashed changes
    }
}
