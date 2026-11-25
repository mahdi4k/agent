FROM nousresearch/hermes-agent:latest

EXPOSE 8000

CMD ["gateway", "run"]