package com.otms.performance.production;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix="otms.production.calculation",name="enabled",havingValue="true",matchIfMissing=true)
public class ProductionScheduler {
    private static final Logger log=LoggerFactory.getLogger(ProductionScheduler.class);
    private final ProductionWorker worker;
    public ProductionScheduler(ProductionWorker worker){this.worker=worker;}
    @Scheduled(fixedDelayString="${otms.production.calculation.interval-ms:15000}",initialDelayString="${otms.production.calculation.initial-delay-ms:15000}")
    public void run(){
        try {worker.processOne();}
        catch(RuntimeException ex){log.error("Production job rolled back; remains queued for retry or cancellation",ex);}
    }
}
