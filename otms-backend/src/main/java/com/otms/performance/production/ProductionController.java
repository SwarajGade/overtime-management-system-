package com.otms.performance.production;

import com.otms.common.dto.ApiResponse;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import static com.otms.performance.production.ProductionDtos.*;

@RestController
@RequestMapping("/api/v1/performance/production")
public class ProductionController {
    private final ProductionService service;
    public ProductionController(ProductionService service){this.service=service;}
    @GetMapping("/departments") public ApiResponse<?> departments(){return ApiResponse.success("OK",service.departments());}
    @GetMapping("/owners") public ApiResponse<?> owners(){return ApiResponse.success("OK",service.owners());}
    @GetMapping("/types") public ApiResponse<?> types(){return ApiResponse.success("OK",service.purities());}
    @PostMapping("/types") public ApiResponse<?> type(@RequestBody PurityInput body){service.createPurity(body);return ApiResponse.success("Created");}
    public record TypeStatus(Boolean active) {}
    @PutMapping("/types/{id}/status") public ApiResponse<?> typeStatus(@PathVariable("id") long id,@RequestBody TypeStatus body){service.purityStatus(id,body.active());return ApiResponse.success("Updated");}
    @GetMapping("/periods") public ApiResponse<?> periods(@RequestParam("month") @org.springframework.format.annotation.DateTimeFormat(iso=org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate month){return ApiResponse.success("OK",service.periods(month));}
    @GetMapping("/owners/summary") public ApiResponse<?> ownersSummary(@RequestParam("month") @org.springframework.format.annotation.DateTimeFormat(iso=org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate month){return ApiResponse.success("OK",service.aggregate(month));}
    @PostMapping("/periods") public ApiResponse<?> create(@RequestBody PeriodInput body){return ApiResponse.success("Created",service.createPeriod(body));}
    @GetMapping("/periods/{id}") public ApiResponse<?> detail(@PathVariable("id") long id){return ApiResponse.success("OK",service.detail(id));}
    @PostMapping("/periods/{id}/roster") public ApiResponse<?> roster(@PathVariable("id") long id,@RequestBody Revision body){service.seedRoster(id,body);return ApiResponse.success("Roster seeded");}
    @PostMapping("/periods/{id}/review-roster") public ApiResponse<?> review(@PathVariable("id") long id,@RequestBody Revision body){service.reviewRoster(id,body);return ApiResponse.success("Reviewed");}
    @PostMapping("/periods/{id}/refresh-sources") public ApiResponse<?> refresh(@PathVariable("id") long id,@RequestBody Revision body){service.refreshSources(id,body);return ApiResponse.success("Refreshed");}
    @PutMapping("/periods/{id}/members") public ApiResponse<?> members(@PathVariable("id") long id,@RequestBody MemberBatch body){service.members(id,body);return ApiResponse.success("Saved");}
    @PutMapping("/periods/{id}/entries") public ApiResponse<?> entries(@PathVariable("id") long id,@RequestBody EntryBatch body){service.entries(id,body);return ApiResponse.success("Saved");}
    @PutMapping("/periods/{id}/grades") public ApiResponse<?> grades(@PathVariable("id") long id,@RequestBody GradeBatch body){service.grades(id,body);return ApiResponse.success("Saved");}
    @PutMapping("/periods/{id}/cash") public ApiResponse<?> cash(@PathVariable("id") long id,@RequestBody CashBatch body){service.cash(id,body);return ApiResponse.success("Saved");}
    @PostMapping("/periods/{id}/queue") public ApiResponse<?> queue(@PathVariable("id") long id,@RequestBody Revision body){service.queue(id,body);return ApiResponse.success("Queued");}
    @PostMapping("/periods/{id}/cancel") public ApiResponse<?> cancel(@PathVariable("id") long id,@RequestBody Revision body){service.cancel(id,body);return ApiResponse.success("Cancelled");}
    @PostMapping("/periods/{id}/approve") public ApiResponse<?> approve(@PathVariable("id") long id,@RequestBody Revision body){service.approve(id,body);return ApiResponse.success("Approved");}
}
