FROM eclipse-temurin:17-jdk

WORKDIR /runner

COPY run-tests.sh /runner/run-tests.sh

RUN chmod +x /runner/run-tests.sh

ENTRYPOINT [ "/runner/run-tests.sh" ]
